"""Phase 4 fixtures: separate migrated SQLite database and private temporary upload directory."""
from datetime import UTC, datetime, timedelta
from secrets import token_urlsafe

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.core import security
from app.core.config import settings
from app.database.session import get_db
from app.main import app
from app.models import AuthSession, User

HAZARDS = '/api/hazards'
ADMIN = '/api/admin/hazards'


class HazardSite:
    def __init__(self, client, factory, uploads):
        self.client = client
        self.factory = factory
        self.uploads = uploads
        self.tokens = {}
        self.ids = {}

    def add_user(self, name, role='user', status='active'):
        with self.factory() as db:
            # Login/password validation is covered separately by the Phase 2 suite.
            user = User(full_name=name, email=f'{name}@example.org', password_hash='test-only-not-a-password-hash',
                        role=role, account_status=status)
            db.add(user)
            db.flush()
            expiry = datetime.now(UTC) + timedelta(hours=1)
            session = AuthSession(user_id=user.user_id, refresh_token_hash=security.digest(token_urlsafe(32)),
                                  expires_at=expiry.replace(tzinfo=None))
            db.add(session)
            db.flush()
            self.ids[name] = user.user_id
            self.tokens[name] = {'Authorization': 'Bearer ' + security.issue('access', user.user_id, session.session_id, expiry)}
            db.commit()
        return self.tokens[name]

    @staticmethod
    def payload(**changes):
        return {'hazard_category_id': 1, 'description': 'Test report: a flooded road is blocking traffic.',
                'latitude': 23.75, 'longitude': 90.4, 'reported_at': (datetime.now(UTC) - timedelta(minutes=10)).isoformat(), **changes}

    def request(self, method, path, actor=None, **kwargs):
        return self.client.request(method, path, headers=self.tokens.get(actor, {}), **kwargs)

    def create(self, actor='owner', **changes):
        response = self.request('POST', HAZARDS, actor, json=self.payload(**changes))
        assert response.status_code == 201, response.text
        return response.json()

    def moderate(self, report_id, status, **extra):
        return self.request('PATCH', f'{ADMIN}/{report_id}/status', 'admin', json={'status': status, **extra})


@pytest.fixture
def hazard_site(tmp_path, monkeypatch):
    engine = create_engine('sqlite:///' + str(tmp_path / 'phase4-test.db'))

    @event.listens_for(engine, 'connect')
    def foreign_keys(connection, _):
        connection.execute('PRAGMA foreign_keys=ON')

    config = Config('alembic.ini')
    config.attributes['engine'] = engine
    command.upgrade(config, 'head')
    factory = sessionmaker(engine)
    root = tmp_path / 'private-uploads'
    monkeypatch.setattr(settings, 'upload_dir', str(root))
    monkeypatch.setattr(settings, 'max_image_size_mb', 5)
    monkeypatch.setattr(settings, 'max_images_per_report', 5)
    monkeypatch.setattr(settings, 'outdated_after_hours', 72)

    def dependency():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = dependency
    try:
        with TestClient(app) as client:
            site = HazardSite(client, factory, root / 'hazard_images')
            site.add_user('owner')
            site.add_user('other')
            site.add_user('third')
            site.add_user('admin', role='admin')
            site.add_user('suspended', status='suspended')
            yield site
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()
