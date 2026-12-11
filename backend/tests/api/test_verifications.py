import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.models import Verification

HAZARDS = '/api/hazards'
ADMIN = '/api/admin/hazards'


def test_confirm_and_flag_counts(hazard_site):
    s = hazard_site
    row = s.create()
    path = f'{HAZARDS}/{row["report_id"]}'
    confirm = s.request('POST', path + '/confirm', 'other')
    assert confirm.status_code == 201, confirm.text
    assert confirm.json()['confirm_count'] == 1 and confirm.json()['user_vote'] == 'confirm'
    flag = s.request('POST', path + '/flag', 'third', json={'comment': 'The report may be inaccurate.'})
    assert flag.status_code == 201, flag.text
    assert flag.json()['confirm_count'] == flag.json()['flag_count'] == 1
    assert flag.json()['verification']['comment'] == 'The report may be inaccurate.'
    assert flag.json()['user_vote'] == 'flag'
    public = s.client.get(path + '/verifications').json()
    assert public == {'confirm_count': 1, 'flag_count': 1, 'user_vote': None, 'reliability_level': 'low'}
    assert s.request('GET', path, 'other').json()['user_vote'] == 'confirm'
    detail = s.client.get(path).json()
    assert detail['status'] == 'pending' and detail['last_updated_at'] == row['last_updated_at']
    assert 'verifications' not in detail
    admin_path = f'{ADMIN}/{row["report_id"]}'
    history = s.request('GET', admin_path + '/verifications', 'admin').json()
    assert [v['verification_type'] for v in history] == ['confirm', 'flag']
    assert history[1]['user_name'] == 'third' and history[1]['verified_at'].endswith('Z')
    assert s.request('GET', admin_path, 'admin').json()['verifications'] == history
    assert s.request('GET', admin_path + '/verifications', 'other').status_code == 403


def test_duplicate_self_and_anonymous_vote(hazard_site):
    s = hazard_site
    report_id = s.create()['report_id']
    path = f'{HAZARDS}/{report_id}'
    assert s.client.post(path + '/confirm').status_code == 401
    assert s.request('POST', path + '/confirm', 'owner').status_code == 403
    assert s.request('POST', path + '/flag', 'owner').status_code == 403
    assert s.request('POST', path + '/confirm', 'other', json={'user_id': s.ids['owner']}).status_code == 422
    assert s.request('POST', path + '/flag', 'other', json={'comment': 'x' * 256}).status_code == 422
    assert s.request('POST', path + '/verifications', 'other', json={'verification_type': 'confirm'}).status_code == 201
    assert s.request('POST', path + '/confirm', 'other').status_code == 409
    assert s.request('POST', path + '/flag', 'other').status_code == 409
    assert s.client.get(path + '/verifications').json()['confirm_count'] == 1
    assert s.client.get(path + '/verifications').json()['flag_count'] == 0
    with s.factory() as db:
        assert db.scalar(select(func.count()).select_from(Verification)) == 1
        db.add(Verification(report_id=report_id, user_id=s.ids['other'], verification_type='flag'))
        with pytest.raises(IntegrityError):
            db.commit()
        db.rollback()
    assert s.moderate(report_id, 'archived').status_code == 200
    assert s.request('POST', path + '/confirm', 'third').status_code == 404
    assert s.request('POST', path + '/flag', 'admin').status_code == 409


def test_many_votes_never_verify_automatically(hazard_site):
    s = hazard_site
    report_id = s.create()['report_id']
    path = f'{HAZARDS}/{report_id}'
    for i in range(5):
        name = f'voter{i}'
        s.add_user(name)
        response = s.request('POST', path + '/confirm', name)
        assert response.status_code == 201, response.text
        assert response.json()['confirm_count'] == i + 1
        assert s.client.get(path).json()['status'] == 'pending'
    assert s.client.get(path).json()['reliability_level'] == 'high'
    assert s.request('POST', path + '/flag', 'third').status_code == 201
    assert s.client.get(path).json()['status'] == 'pending'
    assert s.moderate(report_id, 'verified').json()['status'] == 'verified'
