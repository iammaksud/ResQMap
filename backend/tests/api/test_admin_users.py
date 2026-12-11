"""Phase 5 user management and privilege-change tests."""
BASE = '/api/admin/users'


def test_listing_contract_and_filters(hazard_site):
    s = hazard_site
    s.create()
    legacy = s.request('GET', BASE + '?offset=0&limit=1', 'admin')
    assert isinstance(legacy.json(), list) and len(legacy.json()) == 1
    r = s.request('GET', BASE + '/paginated?search=owner@example.org&role=user&account_status=active&page=1&page_size=1', 'admin')
    assert r.status_code == 200, r.text
    assert r.json()['total'] == 1 and r.json()['items'][0]['report_count'] == 1
    assert 'password_hash' not in r.text
    assert s.request('GET', BASE + '/paginated?page=20', 'admin').json()['items'] == []
    assert s.request('GET', BASE + '/paginated?role=unknown', 'admin').status_code == 422
    assert s.request('GET', BASE + '/paginated?page=1&offset=1', 'admin').status_code == 422


def test_role_change_and_session_revocation(hazard_site):
    s = hazard_site
    path = BASE + '/' + str(s.ids['owner']) + '/role'
    assert s.request('PATCH', path, 'other', json={'role':'admin'}).status_code == 403
    assert s.request('PATCH', path, 'admin', json={'role':'root'}).status_code == 422
    assert s.request('PATCH', path, 'admin', json={'role':'admin'}).json()['role'] == 'admin'
    assert s.request('GET', BASE, 'owner').status_code == 401
    assert s.request('PATCH', path, 'admin', json={'role':'user'}).json()['role'] == 'user'
    assert s.request('GET', '/api/admin/activity-logs?action_type=change_user_role', 'admin').json()['total'] == 2
    assert s.request('PUT', '/api/users/me', 'other', json={'full_name':'Other', 'role':'admin'}).status_code == 422


def test_suspend_reactivate_and_admin_guard(hazard_site):
    s = hazard_site
    admin = BASE + '/' + str(s.ids['admin'])
    assert s.request('PATCH', admin + '/status', 'admin', json={'account_status':'suspended'}).status_code == 409
    assert s.request('PATCH', admin + '/role', 'admin', json={'role':'user'}).status_code == 409
    other = BASE + '/' + str(s.ids['other'])
    assert s.request('PATCH', other + '/status', 'admin', json={'account_status':'suspended'}).json()['account_status'] == 'suspended'
    assert s.request('PATCH', other + '/role', 'admin', json={'role':'admin'}).status_code == 409
    assert s.request('PATCH', other + '/status', 'admin', json={'account_status':'active'}).json()['account_status'] == 'active'
    assert s.request('GET', '/api/users/me', 'other').status_code == 401
    assert s.request('GET', '/api/admin/activity-logs?target_type=user', 'admin').json()['total'] == 2
    assert s.request('PATCH', BASE + '/9999/role', 'admin', json={'role':'admin'}).status_code == 404
