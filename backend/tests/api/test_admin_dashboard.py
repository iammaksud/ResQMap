"""Phase 5 overview, audit, authorization and filtering tests."""
from app.models import ActivityLog

BASE = '/api/admin'


def test_dashboard_counts(hazard_site):
    s = hazard_site
    report = s.create()
    assert s.moderate(report['report_id'], 'verified').status_code == 200
    r = s.request('POST', BASE + '/resources', 'admin', json=dict(category_id=1, name='Test shelter', address='Test road', latitude=23, longitude=90))
    assert r.status_code == 201, r.text
    result = s.request('GET', BASE + '/dashboard', 'admin')
    assert result.status_code == 200, result.text
    d = result.json()
    assert (d['total_users'], d['active_users'], d['suspended_users'], d['active_admins']) == (5, 4, 1, 1)
    assert (d['total_resources'], d['available_resources'], d['total_reports'], d['verified_reports']) == (1, 1, 1, 1)
    assert len(d['resources_by_category']) == 6 and len(d['hazards_by_category']) == 5
    assert sum(x['count'] for x in d['resources_by_category']) == 1
    assert d['recent_reports'][0]['report_id'] == report['report_id']
    assert len(d['recent_activity']) == 2
    assert 'password_hash' not in result.text
    assert s.request('DELETE', BASE + '/resources/' + str(r.json()['resource_id']), 'admin').status_code == 204
    assert s.request('GET', BASE + '/dashboard', 'admin').json()['total_resources'] == 0


def test_dashboard_empty(hazard_site):
    d = hazard_site.request('GET', BASE + '/dashboard?recent_limit=1', 'admin').json()
    assert d['total_reports'] == d['total_resources'] == 0
    assert len(d['recent_users']) == 1
    assert not d['recent_reports'] and not d['recent_activity']


def test_audit_filters_and_redaction(hazard_site):
    s = hazard_site
    uid = s.ids['owner']
    assert s.request('PATCH', BASE + f'/users/{uid}/status', 'admin', json={'account_status':'suspended'}).status_code == 200
    with s.factory() as db:
        db.add(ActivityLog(admin_id=s.ids['admin'], action_type='legacy', target_type='user', target_id=uid, target_name='owner',
                           before_values={'password_hash':'secret-test-value', 'role':'user', 'nested':{'token':'secret-test-value'}}, after_values={'role':'admin'}))
        db.commit()
    r = s.request('GET', BASE + '/activity-logs', 'admin', params={'target_type':'user','search':'owner','admin_id':s.ids['admin'],'page_size':1})
    assert r.status_code == 200, r.text
    assert r.json()['total'] == 2 and r.json()['total_pages'] == 2
    item = r.json()['items'][0]
    assert item['before_values'] == {'role':'user'}
    assert 'secret-test-value' not in r.text
    assert s.request('GET', BASE + '/activity-logs/' + str(item['log_id']), 'admin').json() == item
    assert s.request('GET', BASE + '/activity-logs?action_type=suspend_user', 'admin').json()['total'] == 1
    assert s.request('GET', BASE + '/activity-logs?date_from=2099-01-01', 'admin').json()['total'] == 0
    assert s.request('GET', BASE + '/activity-logs/9999', 'admin').status_code == 404


def test_admin_permissions_and_validation(hazard_site):
    s = hazard_site
    for path in ['/dashboard', '/activity-logs', '/activity-logs/1', '/users/paginated']:
        assert s.request('GET', BASE + path).status_code == 401
        assert s.request('GET', BASE + path, 'owner').status_code == 403
        assert s.request('GET', BASE + path, 'suspended').status_code == 403
    for path in ['/dashboard?recent_limit=0','/activity-logs?page_size=201', '/activity-logs?date_from=2025-01-02&date_to=2025-01-01']:
        assert s.request('GET', BASE + path, 'admin').status_code == 422


def test_admin_hazard_date_filter(hazard_site):
    s = hazard_site
    s.create()
    assert s.request('GET', BASE + '/hazards?date_from=2000-01-01', 'admin').json()['total'] == 1
    assert s.request('GET', BASE + '/hazards?date_to=2000-01-01', 'admin').json()['total'] == 0
    assert s.request('GET', BASE + '/hazards?date_from=2025-02-01&date_to=2025-01-01', 'admin').status_code == 422
