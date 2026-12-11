from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select

from app.models import HazardCategory, HazardReport

HAZARDS = '/api/hazards'
ADMIN = '/api/admin/hazards'
CATEGORIES = '/api/hazard-categories'


def test_approved_hazard_categories(hazard_site):
    s = hazard_site
    with s.factory() as db:
        db.add(HazardCategory(slug='unapproved-test', category_name='Unapproved', marker_icon='test'))
        db.commit()
        extra_id = db.scalar(select(HazardCategory.hazard_category_id).where(HazardCategory.slug == 'unapproved-test'))
    rows = s.client.get(CATEGORIES).json()
    assert {r['slug'] for r in rows} == {'flooded-road', 'blocked-route', 'damaged-bridge', 'fire', 'unsafe-area'}
    assert s.client.get(f'{CATEGORIES}/{rows[0]["hazard_category_id"]}').json() == rows[0]
    assert s.client.get(f'{CATEGORIES}/{extra_id}').status_code == 404
    assert s.request('POST', HAZARDS, 'owner', json=s.payload(hazard_category_id=extra_id)).status_code == 404


def test_successful_creation(hazard_site):
    s = hazard_site
    row = s.create(reported_at='2024-01-02T09:30:00+06:00')
    assert row['status'] == 'pending' and row['user_id'] == s.ids['owner']
    assert row['reported_at'] == '2024-01-02T03:30:00Z'
    assert row['reporter']['full_name'] == 'owner' and 'email' not in row['reporter']
    assert row['title'] == row['category_name'] == 'Flooded Road'
    assert row['marker_icon'] == 'flooded-road' and isinstance(row['latitude'], float)
    assert row['images'] == [] and row['updates'] == []
    assert row['confirm_count'] == row['flag_count'] == 0
    assert not row['is_potentially_outdated']  # freshness is submission/update time, not the event time
    assert row['created_at'].endswith('Z') and row['updated_at'].endswith('Z')
    assert s.client.post(HAZARDS, json=s.payload()).status_code == 401
    with s.factory() as db:
        assert db.get(HazardReport, row['report_id']).user_id == s.ids['owner']


@pytest.mark.parametrize('changes,code', [
    ({'description': 'short'}, 422), ({'description': ' ' * 30}, 422), ({'description': 'x' * 1001}, 422),
    ({'latitude': 90.01}, 422), ({'longitude': -180.01}, 422), ({'latitude': 'NaN'}, 422),
    ({'longitude': 'Infinity'}, 422), ({'latitude': True}, 422), ({'hazard_category_id': True}, 422),
    ({'hazard_category_id': 99999}, 404), ({'hazard_category_id': 0}, 422),
    ({'reported_at': 'not a date'}, 422), ({'reported_at': '2999-01-01T00:00:00Z'}, 422),
    ({'reported_at': '2024-01-01'}, 422), ({'reported_at': 1700000000}, 422),
    ({'status': 'verified'}, 422), ({'user_id': 2}, 422), ({'title': 'Unapproved field'}, 422),
    ({'address': 'Unapproved field'}, 422), ({'description': None}, 422),
])
def test_invalid_report(hazard_site, changes, code):
    s = hazard_site
    response = s.request('POST', HAZARDS, 'owner', json=s.payload(**changes))
    assert response.status_code == code, response.text
    assert s.client.get(HAZARDS).json()['total'] == 0


def test_multipart_without_image(hazard_site):
    s = hazard_site
    fields = [(k, (None, str(v))) for k, v in s.payload().items()]
    response = s.request('POST', HAZARDS, 'owner', files=fields)
    assert response.status_code == 201, response.text
    assert response.json()['images'] == []
    duplicate = s.request('POST', HAZARDS, 'owner', files=fields + [('description', (None, 'A duplicated description for testing.'))])
    assert duplicate.status_code == 422
    assert s.request('POST', HAZARDS, 'owner', files=fields + [('status', (None, 'verified'))]).status_code == 422
    assert s.request('POST', HAZARDS, 'owner', content=b'text',).status_code == 415
    assert s.client.get(HAZARDS).json()['total'] == 1


def test_listing_and_visibility(hazard_site):
    s = hazard_site
    pending = s.create()
    verified = s.create(hazard_category_id=2)
    archived = s.create(hazard_category_id=3)
    removed = s.create(hazard_category_id=4)
    for row, status in [(verified, 'verified'), (archived, 'archived'), (removed, 'removed')]:
        assert s.moderate(row['report_id'], status).status_code == 200
    listing = s.client.get(HAZARDS).json()
    assert listing['total'] == 2
    assert {r['report_id'] for r in listing['items']} == {pending['report_id'], verified['report_id']}
    assert s.client.get(HAZARDS + '/markers').json() == listing
    assert s.client.get(HAZARDS, params={'status': 'archived'}).json()['total'] == 0
    assert s.request('GET', ADMIN, 'admin').json()['total'] == 4
    assert s.request('GET', ADMIN, 'other').status_code == 403


def test_detail(hazard_site):
    s = hazard_site
    row = s.create()
    path = f'{HAZARDS}/{row["report_id"]}'
    assert s.client.get(path).json() == row
    assert s.client.get(HAZARDS + '/999999').status_code == 404
    assert s.client.get(HAZARDS + '/0').status_code == 422
    assert s.moderate(row['report_id'], 'archived').status_code == 200
    assert s.client.get(path).status_code == 404
    assert s.request('GET', path, 'other').status_code == 404
    assert s.request('GET', path, 'owner').json()['status'] == 'archived'
    assert s.request('GET', path, 'admin').json()['status'] == 'archived'


def test_my_reports(hazard_site):
    s = hazard_site
    a = s.create()
    b = s.create(actor='other')
    c = s.create()
    assert s.moderate(c['report_id'], 'rejected').status_code == 200
    mine = s.request('GET', HAZARDS + '/mine', 'owner').json()
    assert {r['report_id'] for r in mine['items']} == {a['report_id'], c['report_id']}
    assert s.request('GET', HAZARDS + '/mine', 'other').json()['items'][0]['report_id'] == b['report_id']
    assert s.client.get(HAZARDS + '/mine').status_code == 401
    assert s.request('GET', HAZARDS + '/mine', 'owner', params={'status': 'removed'}).json()['total'] == 1
    assert s.request('GET', f'{HAZARDS}/{c["report_id"]}', 'other').status_code == 404
    assert s.request('GET', f'{HAZARDS}/{c["report_id"]}', 'owner').json()['status'] == 'removed'


def test_ownership_and_permitted_edit(hazard_site):
    s = hazard_site
    row = s.create()
    path = f'{HAZARDS}/{row["report_id"]}'
    change = {'description': 'Updated description with more specific details.', 'hazard_category_id': 2,
              'latitude': 23.751, 'longitude': 90.41}
    assert s.request('PATCH', path, 'other', json=change).status_code == 403
    assert s.client.patch(path, json=change).status_code == 401
    assert s.request('PATCH', path, 'owner', json={'latitude': 23.8}).status_code == 422
    assert s.request('PATCH', path, 'owner', json={'description': None}).status_code == 422
    assert s.request('PATCH', path, 'owner', json={}).status_code == 422
    updated = s.request('PATCH', path, 'owner', json=change)
    assert updated.status_code == 200, updated.text
    data = updated.json()
    assert data['description'] == change['description'] and data['marker_icon'] == 'blocked-route'
    assert data['user_id'] == s.ids['owner'] and data['status'] == 'pending'
    assert row['description'] in data['updates'][0]['update_note']
    assert s.request('POST', path + '/confirm', 'other').status_code == 201
    assert s.request('PATCH', path, 'owner', json=change).status_code == 409
    assert s.moderate(row['report_id'], 'verified').status_code == 200
    assert s.request('PATCH', path, 'owner', json=change).status_code == 409
    assert s.request('POST', path + '/updates', 'owner', json={'update_note': 'The hazard is still present.'}).status_code == 201


def test_filters_pagination_and_nearby(hazard_site):
    s = hazard_site
    a = s.create(description='Flooded test road near the market.', latitude=23.75, longitude=90.4)
    b = s.create(description='Flooded test road near the school.', latitude=23.76, longitude=90.4)
    c = s.create(hazard_category_id=2, description='Blocked test road far from the market.', latitude=24.5, longitude=90.4)
    assert s.moderate(b['report_id'], 'verified').status_code == 200
    assert s.client.get(HAZARDS, params={'hazard_category_id': 1}).json()['total'] == 2
    assert s.client.get(HAZARDS, params={'search': 'market'}).json()['total'] == 2
    assert s.client.get(HAZARDS, params={'search': f'#{c["report_id"]}'}).json()['items'][0]['report_id'] == c['report_id']
    assert s.client.get(HAZARDS, params={'search': '%'}).json()['total'] == 0
    assert s.client.get(HAZARDS, params=[('hazard_category_id', 1), ('hazard_category_id', 2), ('status', 'verified'), ('status', 'pending')]).json()['total'] == 3
    assert s.client.get(HAZARDS, params={'page_size': 1, 'page': 2}).json()['total_pages'] == 3
    assert len(s.client.get(HAZARDS, params={'page_size': 1, 'page': 2}).json()['items']) == 1
    assert s.client.get(HAZARDS, params={'page_size': 201}).status_code == 422
    assert s.client.get(HAZARDS, params={'page': 99}).json()['items'] == []
    params = {'latitude': 23.75, 'longitude': 90.4, 'radius_km': 2}
    results = s.client.get(HAZARDS + '/nearby', params=params).json()
    assert [r['report_id'] for r in results['items']] == [a['report_id'], b['report_id']]
    assert results['items'][0]['distance_km'] == 0 and 1 < results['items'][1]['distance_km'] < 1.2
    combined = s.client.get(HAZARDS + '/nearby', params={**params, 'status': 'verified', 'hazard_category_id': 1, 'search': 'school'}).json()
    assert combined['total'] == 1 and combined['items'][0]['report_id'] == b['report_id']
    assert s.client.get(HAZARDS + '/nearby', params={'latitude': 23.75}).status_code == 422
    assert s.client.get(HAZARDS + '/nearby', params={**params, 'radius_km': -1}).status_code == 422
    assert s.client.get(HAZARDS + '/nearby', params={**params, 'longitude': 181}).status_code == 422
    assert s.client.get(HAZARDS, params={'sort_by': 'distance'}).status_code == 422
    assert s.client.get(HAZARDS + '/nearby', params={**params, 'status': 'removed'}).json()['total'] == 0


def test_nearby_across_date_line(hazard_site):
    s = hazard_site
    row = s.create(latitude=0, longitude=-179.99)
    s.create(latitude=0, longitude=179.5)
    results = s.client.get(HAZARDS + '/nearby', params={'latitude': 0, 'longitude': 179.99, 'radius_km': 3}).json()
    assert results['total'] == 1 and results['items'][0]['report_id'] == row['report_id']
    assert 2 < results['items'][0]['distance_km'] < 2.3


def test_suspended_restrictions(hazard_site):
    s = hazard_site
    row = s.create()
    path = f'{HAZARDS}/{row["report_id"]}'
    assert s.request('POST', HAZARDS, 'suspended', json=s.payload()).status_code == 403
    assert s.request('POST', path + '/confirm', 'suspended').status_code == 403
    assert s.request('POST', path + '/flag', 'suspended').status_code == 403
    assert s.request('POST', path + '/verifications', 'suspended', json={'verification_type': 'confirm'}).status_code == 403
    assert s.request('GET', HAZARDS + '/mine', 'suspended').status_code == 403
    assert s.client.get(HAZARDS).status_code == 200


def test_sorting_empty_search_and_payload_errors(hazard_site):
    s = hazard_site
    older = s.create(reported_at='2023-01-02T00:00:00Z')['report_id']
    newer = s.create(reported_at='2024-01-02T00:00:00Z')['report_id']
    assert [r['report_id'] for r in s.client.get(HAZARDS).json()['items']] == [newer, older]
    assert [r['report_id'] for r in s.client.get(HAZARDS, params={'sort_order': 'asc'}).json()['items']] == [older, newer]
    assert s.client.get(HAZARDS + '/nearby', params={'latitude': 0, 'longitude': 0, 'radius_km': 1}).json() == {
        'items': [], 'total': 0, 'page': 1, 'page_size': 50, 'total_pages': 0}
    assert s.client.post(HAZARDS, content=b'{oops', headers={**s.tokens['owner'], 'Content-Type': 'application/json'}).status_code == 422
    assert s.client.post(HAZARDS, content=b'wrong-boundary', headers={**s.tokens['owner'], 'Content-Type': 'multipart/form-data; boundary=test'}).status_code == 400
    assert s.client.get(HAZARDS, params={'status': 'invalid'}).status_code == 422
