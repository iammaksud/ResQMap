from datetime import UTC, datetime, timedelta
from secrets import token_urlsafe

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.core import security
from app.database.session import get_db
from app.main import app
from app.models import ActivityLog, AuthSession, EmergencyResource, User

PUBLIC = "/api/resources"
ADMIN = "/api/admin/resources"
CATEGORIES = "/api/resource-categories"
PAYLOAD = dict(category_id=1, name="Test Shelter", address="Test Dhaka", latitude=23.75, longitude=90.40, description="Test only", contact_info="Test contact")


@pytest.fixture
def site(tmp_path):
    engine = create_engine("sqlite:///" + str(tmp_path / "resources.db"))

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    config = Config("alembic.ini")
    config.attributes["engine"] = engine
    command.upgrade(config, "head")
    factory = sessionmaker(engine)
    tokens = {}
    with factory() as db:
        for role in ("admin", "user"):
            user = User(full_name=role, email=f"{role}@example.org", role=role, password_hash=security.hasher.hash(token_urlsafe(24)))
            db.add(user)
            db.flush()
            expiry = datetime.now(UTC) + timedelta(hours=1)
            session = AuthSession(user_id=user.user_id, refresh_token_hash=security.digest(token_urlsafe(32)), expires_at=expiry.replace(tzinfo=None))
            db.add(session)
            db.flush()
            tokens[role] = {"Authorization": "Bearer " + security.issue("access", user.user_id, session.session_id, expiry)}
        db.commit()

    def dependency():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = dependency
    try:
        with TestClient(app) as client:
            yield client, tokens, factory
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def create(site, **changes):
    c, tokens, _ = site
    response = c.post(ADMIN, json={**PAYLOAD, **changes}, headers=tokens["admin"])
    assert response.status_code == 201, response.text
    return response.json()


def admin(site, method, suffix="", **kwargs):
    return site[0].request(method, ADMIN + suffix, headers=site[1]["admin"], **kwargs)


def test_categories(site):
    c = site[0]
    rows = c.get(CATEGORIES).json()
    assert {r["slug"] for r in rows} == {"shelter", "medical", "water", "food", "charging", "evacuation"}
    assert c.get(CATEGORIES + "/1").json() == rows[0]
    assert c.get(CATEGORIES + "/999").status_code == 404


def test_admin_creation(site):
    row = create(site)
    assert row["name"] == PAYLOAD["name"] and row["is_active"] and row["status"] == "available"
    assert isinstance(row["latitude"], float) and row["marker_icon"] == "shelter"
    with site[2]() as db:
        assert db.scalar(select(ActivityLog)).action_type == "create_resource"


def test_regular_creation(site):
    c, tokens, _ = site
    assert c.post(ADMIN, json=PAYLOAD, headers=tokens["user"]).status_code == 403
    assert c.post(ADMIN, json=PAYLOAD).status_code == 401


def test_list(site):
    a = create(site)
    create(site, status="unavailable")
    create(site, is_active=False)
    assert site[0].get(PUBLIC).json()["items"] == [a]
    assert admin(site, "GET").json()["total"] == 3
    assert site[0].get(PUBLIC + "/markers").json()["items"] == [a]


def test_detail(site):
    row = create(site)
    assert site[0].get(f'{PUBLIC}/{row["resource_id"]}').json() == row
    assert site[0].get(PUBLIC + "/999").status_code == 404


def test_update(site):
    row = create(site)
    suffix = f'/{row["resource_id"]}'
    result = admin(site, "PATCH", suffix, json={"name": "New name", "category_id": 2, "contact_info": None})
    assert result.status_code == 200, result.text
    assert result.json()["name"] == "New name" and result.json()["marker_icon"] == "medical"
    assert result.json()["contact_info"] is None
    assert admin(site, "PUT", suffix, json=PAYLOAD).json()["marker_icon"] == "shelter"


def test_unauthorized_update(site):
    row = create(site)
    url = f'{ADMIN}/{row["resource_id"]}'
    for method, suffix, payload in [("PATCH", "", {"name": "Changed"}), ("PUT", "", PAYLOAD), ("PATCH", "/activation", {"is_active": False}), ("PATCH", "/availability", {"status": "unavailable"}), ("DELETE", "", None)]:
        assert site[0].request(method, url + suffix, json=payload, headers=site[1]["user"]).status_code == 403
        assert site[0].request(method, url + suffix, json=payload).status_code == 401
    assert site[0].get(f'{PUBLIC}/{row["resource_id"]}').json() == row


def test_delete(site):
    row = create(site)
    suffix = f'/{row["resource_id"]}'
    assert admin(site, "DELETE", suffix).status_code == 204
    assert admin(site, "GET", suffix).status_code == 404
    assert site[0].get(PUBLIC + suffix).status_code == 404
    assert admin(site, "DELETE", suffix).status_code == 404
    with site[2]() as db:
        assert db.get(EmergencyResource, row["resource_id"]).deleted_at is not None
        assert db.scalar(select(ActivityLog).where(ActivityLog.action_type == "delete_resource")) is not None


def test_activation(site):
    row = create(site)
    suffix = f'/{row["resource_id"]}'
    assert admin(site, "PATCH", suffix + "/activation", json={"is_active": False}).json()["status"] == "available"
    assert site[0].get(PUBLIC + suffix).status_code == 404
    assert admin(site, "GET", params={"is_active": False}).json()["total"] == 1
    assert admin(site, "PATCH", suffix + "/activation", json={"is_active": True}).json()["is_active"]
    assert site[0].get(PUBLIC + suffix).status_code == 200


def test_availability(site):
    row = create(site)
    suffix = f'/{row["resource_id"]}'
    assert admin(site, "PATCH", suffix + "/availability", json={"status": "unavailable"}).json()["is_active"]
    assert site[0].get(PUBLIC + suffix).status_code == 404
    assert admin(site, "GET", params={"status": "unavailable"}).json()["total"] == 1
    assert admin(site, "PATCH", suffix + "/availability", json={"status": "available"}).status_code == 200
    assert site[0].get(PUBLIC + suffix).status_code == 200


def test_category_filter(site):
    create(site)
    create(site, category_id=2)
    create(site, category_id=3)
    result = site[0].get(PUBLIC, params=[("category_id", 1), ("category_id", 2)]).json()
    assert result["total"] == 2
    assert {r["category_id"] for r in result["items"]} == {1, 2}


def test_search(site):
    create(site, name="Alpha Shelter", address="Dhaka")
    create(site, name="Beta Shelter", address="Other")
    c = site[0]
    assert c.get(PUBLIC, params={"search": "alpha DHAKA"}).json()["total"] == 1
    assert c.get(PUBLIC, params={"name": "beta"}).json()["total"] == 1
    assert c.get(PUBLIC, params={"location": "other"}).json()["total"] == 1
    assert c.get(PUBLIC, params={"search": "%"}).json()["total"] == 0


def test_pagination(site):
    for name in ("Z", "A", "B"):
        create(site, name=name)
    c = site[0]
    page = c.get(PUBLIC, params={"page": 2, "page_size": 1}).json()
    assert page["items"][0]["name"] == "B" and page["total_pages"] == 3
    assert c.get(PUBLIC, params={"sort_order": "desc"}).json()["items"][0]["name"] == "Z"
    assert c.get(PUBLIC, params={"sort_by": "created_at"}).status_code == 200
    assert c.get(PUBLIC, params={"page_size": 201}).status_code == 422
    assert c.get(PUBLIC, params={"page": 0}).status_code == 422


def test_nearby(site):
    create(site, name="Z Near")
    create(site, name="A Close", latitude=23.76)
    create(site, name="Far", latitude=24.75)
    params = dict(latitude=23.75, longitude=90.4, radius_km=2)
    result = site[0].get(PUBLIC + "/nearby", params=params).json()
    assert result["total"] == 2
    assert [r["name"] for r in result["items"]] == ["Z Near", "A Close"]
    assert result["items"][0]["distance_km"] == 0
    assert 1.10 < result["items"][1]["distance_km"] < 1.12
    assert site[0].get(PUBLIC, params={**params, "sort_by": "distance", "sort_order": "desc"}).json()["items"][0]["name"] == "A Close"


@pytest.mark.parametrize("changes", [{"latitude": 91}, {"longitude": -181}, {"latitude": "NaN"}, {"name": " "}, {"created_by": 2}, {"category_id": 0}])
def test_invalid_creation(site, changes):
    assert admin(site, "POST", json={**PAYLOAD, **changes}).status_code == 422


def test_invalid_filters_and_update(site):
    row = create(site)
    c = site[0]
    for params in ({"latitude": 91, "longitude": 0}, {"latitude": 0}, {"radius_km": 1}, {"sort_by": "distance"}, {"latitude": 0, "longitude": 0, "radius_km": -1}):
        assert c.get(PUBLIC, params=params).status_code == 422
    assert c.get(PUBLIC + "/nearby").status_code == 422
    assert admin(site, "PATCH", f'/{row["resource_id"]}', json={"longitude": 181}).status_code == 422
    assert admin(site, "PATCH", f'/{row["resource_id"]}', json={"name": None}).status_code == 422
    assert admin(site, "POST", json={**PAYLOAD, "category_id": 999}).status_code == 404


def test_empty(site):
    assert site[0].get(PUBLIC).json() == {"items": [], "total": 0, "page": 1, "page_size": 50, "total_pages": 0}


def test_combined(site):
    row = create(site)
    create(site, category_id=2)
    create(site, is_active=False)
    create(site, status="unavailable")
    create(site, latitude=25)
    params = dict(category_id=1, search="Shelter", location="Dhaka", status="available", is_active=True, latitude=23.75, longitude=90.4, radius_km=3, sort_by="distance", page_size=1)
    result = site[0].get(PUBLIC, params=params).json()
    assert result["total"] == 1 and result["items"][0]["resource_id"] == row["resource_id"]


def test_admin_search_contact_and_id(site):
    row = create(site, contact_info="Unique contact")
    assert admin(site, "GET", params={"search": "unique"}).json()["total"] == 1
    assert admin(site, "GET", params={"search": str(row["resource_id"])}).json()["total"] == 1
    assert site[0].get(PUBLIC, params={"search": "unique"}).json()["total"] == 0


def test_public_cannot_discover_hidden(site):
    hidden = create(site, is_active=False)
    c, tokens, _ = site
    assert c.get(PUBLIC, params={"is_active": False}).json()["total"] == 0
    assert c.get(PUBLIC + "/markers", params={"is_active": False}).json()["total"] == 0
    assert c.get(f'{PUBLIC}/{hidden["resource_id"]}', headers=tokens["user"]).status_code == 404
    assert c.get(ADMIN, headers=tokens["user"]).status_code == 403


def test_additional_validation(site):
    for changes in ({"latitude": True}, {"category_id": True}, {"description": "a" * 1001}, {"contact_info": "a" * 151}):
        assert admin(site, "POST", json={**PAYLOAD, **changes}).status_code == 422


def test_safe_database_error(site):
    from unittest.mock import patch
    from sqlalchemy.exc import SQLAlchemyError
    with patch("app.services.resource_service.list_resources", side_effect=SQLAlchemyError("private database detail")):
        result = site[0].get(PUBLIC)
    assert result.status_code == 503
    assert result.json() == {"detail": "Database operation failed"}


def test_creation_date_sort(site):
    older = create(site, name="Z Older")
    newer = create(site, name="A Newer")
    with site[2]() as db:
        db.get(EmergencyResource, older["resource_id"]).created_at = datetime(2025, 1, 1)
        db.get(EmergencyResource, newer["resource_id"]).created_at = datetime(2026, 1, 1)
        db.commit()
    for order, first in (("asc", older), ("desc", newer)):
        page = site[0].get(PUBLIC, params={"sort_by": "created_at", "sort_order": order, "page_size": 1}).json()
        assert page["items"][0]["resource_id"] == first["resource_id"]


def test_nearby_date_line(site):
    across = create(site, latitude=0, longitude=-179.9)
    create(site, latitude=1, longitude=179.9)
    result = site[0].get(PUBLIC + "/nearby", params={"latitude": 0, "longitude": 179.9, "radius_km": 30}).json()
    assert result["total"] == 1
    assert result["items"][0]["resource_id"] == across["resource_id"]
