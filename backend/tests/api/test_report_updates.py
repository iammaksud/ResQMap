from sqlalchemy import select

from app.models import ActivityLog, ReportUpdate

HAZARDS = '/api/hazards'


def test_report_update_history(hazard_site):
    s = hazard_site
    row = s.create()
    report_id = row['report_id']
    path = f'{HAZARDS}/{report_id}/updates'
    assert s.client.get(path).json() == []
    assert s.client.post(path, json={'update_note': 'Test update for the report.'}).status_code == 401
    assert s.request('POST', path, 'other', json={'update_note': 'Test update for the report.'}).status_code == 403
    assert s.request('POST', path, 'suspended', json={'update_note': 'Test update for the report.'}).status_code == 403
    assert s.request('POST', path, 'owner', json={'update_note': 'short'}).status_code == 422
    assert s.request('POST', path, 'owner', json={'update_note': 'x' * 1001}).status_code == 422
    assert s.request('POST', path, 'owner', json={'update_note': 'Test update for the report.', 'user_id': s.ids['admin']}).status_code == 422
    first = s.request('POST', path, 'owner', json={'update_note': '  The road remains blocked today.  '})
    assert first.status_code == 201, first.text
    assert first.json()['update_note'] == 'The road remains blocked today.'
    assert first.json()['user_id'] == s.ids['owner'] and first.json()['user_name'] == 'owner'
    second = s.request('POST', path, 'admin', json={'update_note': 'An administrator is reviewing the report.'})
    assert second.status_code == 201, second.text
    assert second.json()['user_name'] == 'admin' and second.json()['updated_at'].endswith('Z')
    assert s.moderate(report_id, 'verified').status_code == 200
    history = s.client.get(path).json()
    assert len(history) == 3 and history[0]['user_id'] == s.ids['admin']
    assert history[1] == second.json() and history[2] == first.json()
    detail = s.client.get(f'{HAZARDS}/{report_id}').json()
    assert detail['updates'] == history and detail['last_updated_at'] == history[0]['updated_at']
    assert s.moderate(report_id, 'archived').status_code == 200
    assert s.request('POST', path, 'owner', json={'update_note': 'An unauthorized closed report update.'}).status_code == 409
    assert s.client.get(path).status_code == 404
    assert len(s.request('GET', path, 'owner').json()) == 4
    with s.factory() as db:
        assert len(list(db.scalars(select(ReportUpdate)))) == 4
        assert db.scalar(select(ActivityLog).where(ActivityLog.action_type == 'add_report_update')).admin_id == s.ids['admin']
