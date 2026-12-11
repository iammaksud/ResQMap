from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.models import ActivityLog, HazardReport, ReportUpdate

HAZARDS = '/api/hazards'
ADMIN = '/api/admin/hazards'


def test_status_transitions_and_audit(hazard_site):
    s = hazard_site
    row = s.create()
    report_id = row['report_id']
    assert s.moderate(report_id, 'pending').status_code == 422
    statuses = [('under_review', 'under_review'), ('flagged', 'flagged'), ('verified', 'verified'),
                ('expired', 'outdated'), ('verified', 'verified'), ('resolved', 'archived'),
                ('under_review', 'under_review'), ('rejected', 'removed')]
    for requested, canonical in statuses:
        response = s.moderate(report_id, requested, reason='Private test moderation rationale')
        assert response.status_code == 200, response.text
        assert response.json()['status'] == canonical
        assert response.json()['moderated_at'] is not None
        assert response.json()['updates'][0]['user_id'] == s.ids['admin']
        assert 'Private test moderation rationale' not in response.json()['updates'][0]['update_note']
    assert s.moderate(report_id, 'verified').status_code == 409
    assert s.client.get(f'{HAZARDS}/{report_id}').status_code == 404
    with s.factory() as db:
        logs = list(db.scalars(select(ActivityLog).where(ActivityLog.target_type == 'hazard_report', ActivityLog.target_id == report_id).order_by(ActivityLog.log_id)))
        assert len(logs) == len(statuses)
        assert logs[0].before_values == {'status': 'pending'}
        assert logs[-1].after_values['status'] == 'removed' and logs[-1].after_values['reason'] == 'Private test moderation rationale'
        assert all(log.admin_id == s.ids['admin'] for log in logs)
        assert db.get(HazardReport, report_id).status == 'removed'
        assert len(list(db.scalars(select(ReportUpdate).where(ReportUpdate.report_id == report_id)))) == len(statuses)


def test_unauthorized_status_modification(hazard_site):
    s = hazard_site
    report_id = s.create()['report_id']
    path = f'{ADMIN}/{report_id}'
    for actor in ('owner', 'other', 'suspended'):
        assert s.request('PATCH', path + '/status', actor, json={'status': 'verified'}).status_code == 403
        assert s.request('DELETE', path, actor).status_code == 403
    assert s.client.patch(path + '/status', json={'status': 'verified'}).status_code == 401
    assert s.request('PATCH', f'{HAZARDS}/{report_id}', 'owner', json={'status': 'verified'}).status_code == 422
    assert s.client.get(f'{HAZARDS}/{report_id}').json()['status'] == 'pending'
    assert s.request('DELETE', path, 'admin').status_code == 204
    assert s.request('GET', path, 'admin').json()['status'] == 'removed'


def test_outdated_candidates_and_keep(hazard_site):
    s = hazard_site
    pending = s.create()['report_id']
    verified = s.create()['report_id']
    flagged = s.create()['report_id']
    explicit = s.create()['report_id']
    archived = s.create()['report_id']
    fresh = s.create()['report_id']
    for report_id, status in [(verified, 'verified'), (flagged, 'flagged'), (explicit, 'outdated'), (archived, 'archived')]:
        assert s.moderate(report_id, status).status_code == 200
    with s.factory() as db:
        for i in (pending, verified, flagged, archived):
            db.get(HazardReport, i).last_updated_at = datetime.now(UTC).replace(tzinfo=None) - timedelta(hours=80 if i == pending else 74)
        db.commit()
    path = ADMIN + '/outdated'
    assert s.client.get(path).status_code == 401
    assert s.request('GET', path, 'owner').status_code == 403
    result = s.request('GET', path, 'admin').json()
    assert [r['report_id'] for r in result['items']] == [pending, verified, explicit]
    assert all(r['is_potentially_outdated'] for r in result['items'])
    assert s.client.get(f'{HAZARDS}/{pending}').json()['status'] == 'pending'
    assert s.client.get(f'{HAZARDS}/{fresh}').json()['is_potentially_outdated'] is False
    assert s.moderate(verified, 'verified').status_code == 200
    assert s.moderate(verified, 'verified').status_code == 409
    assert s.moderate(pending, 'outdated').status_code == 200
    assert s.moderate(explicit, 'archived').status_code == 200
    assert [r['report_id'] for r in s.request('GET', path, 'admin').json()['items']] == [pending]
    assert s.request('GET', f'{ADMIN}/{explicit}', 'admin').json()['status'] == 'archived'


def test_admin_report_search_and_activity_endpoint(hazard_site):
    s = hazard_site
    first = s.create()['report_id']
    second = s.create(actor='other', hazard_category_id=2)['report_id']
    assert s.request('POST', f'{HAZARDS}/{first}/flag', 'other', json={'comment': 'Check details'}).status_code == 201
    assert s.moderate(first, 'under_review', reason='Private admin decision').status_code == 200
    params = {'search': 'owner', 'has_flags': 'true', 'status': 'under_review', 'hazard_category_id': 1}
    result = s.request('GET', ADMIN, 'admin', params=params).json()
    assert [r['report_id'] for r in result['items']] == [first]
    assert [r['report_id'] for r in s.request('GET', ADMIN, 'admin', params={'has_flags': 'false'}).json()['items']] == [second]
    path = f'{ADMIN}/{first}/activity'
    assert s.client.get(path).status_code == 401
    assert s.request('GET', path, 'owner').status_code == 403
    rows = s.request('GET', path, 'admin').json()
    assert len(rows) == 1 and rows[0]['admin_name'] == 'admin' and rows[0]['admin_id'] == s.ids['admin']
    assert rows[0]['before_values'] == {'status': 'pending'} and rows[0]['after_values'] == {'status': 'under_review', 'reason': 'Private admin decision'}
    assert rows[0]['action_time'].endswith('Z')
    assert s.request('GET', f'{ADMIN}/{second}/activity', 'admin').json() == []
    assert s.client.get(HAZARDS, params={'search': 'owner'}).json()['total'] == 0
