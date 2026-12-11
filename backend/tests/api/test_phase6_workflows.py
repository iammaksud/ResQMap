"""Cross-feature HTTP acceptance tests with migrated SQLite and temporary images.

These exercise the API boundary, not a browser or a live MySQL server.
"""
from datetime import UTC, datetime
from io import BytesIO

from PIL import Image
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app


def test_guest_user_admin_journey(hazard_site):
    site = hazard_site
    admin = site.tokens['admin']
    origin = {'Origin': settings.frontend_origin, 'X-ResQMap-Client': 'web'}
    password = 'isolated-test-password-123'
    with TestClient(app) as guest, TestClient(app) as alice, TestClient(app) as bob:
        assert guest.get('/api/resource-categories').status_code == 200
        assert guest.get('/api/hazard-categories').status_code == 200
        created = guest.post('/api/admin/resources', headers=admin, json={
            'category_id': 1, 'name': 'Acceptance shelter', 'address': 'Test road',
            'latitude': 23.75, 'longitude': 90.4})
        assert created.status_code == 201, created.text
        rid = created.json()['resource_id']
        assert guest.get('/api/resources', params={'search':'Acceptance'}).json()['total'] == 1
        assert guest.get('/api/resources/markers').json()['items'][0]['resource_id'] == rid
        assert guest.get('/api/resources/nearby', params={'latitude':23.75,'longitude':90.4,'radius_km':5}).json()['total'] == 1
        assert guest.get(f'/api/resources/{rid}').status_code == 200
        for client, name in [(alice, 'Alice Journey'), (bob, 'Bob Journey')]:
            email = name.split()[0].lower() + '@example.org'
            registration = client.post('/api/auth/register', json={'full_name':name,'email':email,'password':password})
            assert registration.status_code == 201, registration.text
            login = client.post('/api/auth/login', headers=origin, json={'email':email,'password':password})
            assert login.status_code == 200, login.text
            assert 'httponly' in login.headers['set-cookie'].lower()
            assert 'samesite=strict' in login.headers['set-cookie'].lower()
            client.headers.update({'Authorization':'Bearer '+login.json()['access_token']})
            assert client.get('/api/users/me').json()['full_name'] == name
        uid = alice.get('/api/users/me').json()['user_id']
        assert alice.put('/api/users/me', json={'full_name':'Alice Updated'}).status_code == 200
        assert alice.put('/api/users/me', json={'full_name':'Alice Updated','role':'admin'}).status_code == 422
        assert alice.get('/api/admin/dashboard').status_code == 403
        png = BytesIO()
        Image.new('RGB', (20,20), '#aa2233').save(png, format='PNG')
        report = alice.post('/api/hazards', data={'hazard_category_id':'1','description':'A flooded street blocks the crossing.',
            'latitude':'23.75','longitude':'90.4','reported_at':datetime.now(UTC).isoformat()}, files={'image':('photo.png',png.getvalue(),'image/png')})
        assert report.status_code == 201, report.text
        hazard = report.json()['report_id']
        path = f'/api/hazards/{hazard}'
        assert guest.get('/api/hazards/markers').json()['total'] == 1
        assert guest.get('/api/hazards/nearby', params={'latitude':23.75,'longitude':90.4,'radius_km':5}).json()['total'] == 1
        assert bob.get(path).status_code == 200
        images = alice.get(path+'/images').json()
        assert len(images) == 1
        image_path = path+'/images/'+str(images[0]['image_id'])
        assert guest.get(image_path).headers['content-type'].startswith('image/')
        assert bob.delete(image_path).status_code == 403
        vote = bob.post(path+'/confirm')
        assert vote.status_code == 201, vote.text
        assert bob.post(path+'/flag').status_code == 409
        assert guest.get(path).json()['status'] == 'pending'
        assert alice.get('/api/hazards/mine').json()['items'][0]['report_id'] == hazard
        assert guest.get(f'/api/admin/hazards/{hazard}', headers=admin).status_code == 200
        assert guest.patch(f'/api/admin/hazards/{hazard}/status', headers=admin, json={'status':'verified'}).status_code == 200
        assert guest.get(path).json()['status'] == 'verified'
        assert guest.get(path+'/updates').status_code == 200
        assert guest.get('/api/admin/users/paginated',headers=admin,params={'search':'Alice'}).json()['total'] == 1
        assert guest.patch(f'/api/admin/resources/{rid}/availability',headers=admin,json={'status':'unavailable'}).status_code == 200
        assert guest.get('/api/resources').json()['total'] == 0
        dashboard = guest.get('/api/admin/dashboard',headers=admin).json()
        assert dashboard['verified_reports'] == 1 and dashboard['total_resources'] == 1
        assert guest.get('/api/admin/activity-logs',headers=admin).json()['total'] >= 3
        assert guest.patch(f'/api/admin/users/{uid}/status',headers=admin,json={'account_status':'suspended'}).status_code == 200
        assert alice.get('/api/users/me').status_code in (401,403)
        assert guest.patch(f'/api/admin/users/{uid}/status',headers=admin,json={'account_status':'active'}).status_code == 200
        assert bob.post('/api/auth/logout',headers=origin).status_code == 204
        assert bob.get('/api/users/me').status_code == 401


def test_browser_origin_and_session_rotation(hazard_site):
    with TestClient(app) as client:
        trusted = {'Origin':settings.frontend_origin,'X-ResQMap-Client':'web'}
        preflight = client.options('/api/auth/login',headers={'Origin':settings.frontend_origin,
            'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-resqmap-client'})
        assert preflight.status_code == 200
        assert preflight.headers['access-control-allow-origin'] == settings.frontend_origin
        assert preflight.headers['access-control-allow-credentials'] == 'true'
        assert client.post('/api/auth/login',headers={'Origin':'https://untrusted.example','X-ResQMap-Client':'web'},json={'email':'test@example.org','password':'test'}).status_code == 403
        data = {'full_name':'Rotation Test','email':'rotation@example.org','password':'isolated-test-password-123'}
        assert client.post('/api/auth/register',json=data).status_code == 201
        login = client.post('/api/auth/login',headers=trusted,json={k:data[k] for k in ['email','password']})
        assert login.status_code == 200
        old_cookie = client.cookies.get('resqmap_refresh')
        rotated = client.post('/api/auth/refresh',headers=trusted)
        assert rotated.status_code == 200
        assert client.cookies.get('resqmap_refresh') != old_cookie
        assert client.get('/api/users/me',headers={'Authorization':'Bearer '+rotated.json()['access_token']}).status_code == 200
