from datetime import UTC, datetime, timedelta
from secrets import token_urlsafe
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.core import security
from app.database.base import Base
from app.dependencies import get_db
from app.main import app
from app.models import User, AuthSession

ACCOUNT = {"full_name": "Test Member", "email": "member@example.org"}


@pytest.fixture
def site(tmp_path):
    engine = create_engine("sqlite:///" + str(tmp_path / "auth.db"))
    Base.metadata.create_all(engine)
    factory = sessionmaker(engine)

    def dependency():
        with factory() as db:
            yield db

    app.dependency_overrides[get_db] = dependency
    with TestClient(app, headers={"X-ResQMap-Client": "web"}) as client:
        yield client, factory
    app.dependency_overrides.pop(get_db)
    engine.dispose()


@pytest.fixture
def member(site):
    client, factory = site
    data = {**ACCOUNT, "password": token_urlsafe(24)}
    assert client.post("/api/auth/register", json=data).status_code == 201
    return client, factory, data


def login(client, data):
    return client.post("/api/auth/login", json={k: data[k] for k in ("email", "password")})


def bearer(token):
    return {"Authorization": "Bearer " + token}


def test_registration(member):
    _, factory, data = member
    with factory() as db:
        user = db.scalar(select(User))
        assert user.role == "user" and user.account_status == "active"
        assert user.password_hash.startswith("$argon2id$") and security.matches(user.password_hash, data["password"])


def test_duplicate(member):
    c, _, data = member
    assert c.post("/api/auth/register", json={**data, "email": data["email"].upper()}).status_code == 409


@pytest.mark.parametrize("invalid", [{"email": "bad"}, {"full_name": " "}, {"password": "short"}, {"role": "admin"}])
def test_invalid_registration(site, invalid):
    payload = {**ACCOUNT, "password": token_urlsafe(24), **invalid}
    result = site[0].post("/api/auth/register", json=payload)
    assert result.status_code == 422 and payload["password"] not in result.text


def test_login(member):
    c, factory, data = member
    response = login(c, data)
    assert response.status_code == 200 and "HttpOnly" in response.headers["set-cookie"]
    assert "password_hash" not in response.text and "refresh_token" not in response.json()
    with factory() as db:
        assert db.scalar(select(AuthSession)).refresh_token_hash == security.digest(c.cookies["resqmap_refresh"])


def test_incorrect_password(member):
    c, _, data = member
    assert login(c, {**data, "password": token_urlsafe(20)}).status_code == 401


@pytest.mark.parametrize("kind", ["missing", "invalid", "expired", "refresh"])
def test_protection(member, kind):
    c, _, data = member
    login(c, data)
    token = {"invalid": "invalid", "expired": security.issue("access", 1, 1, datetime.now(UTC)-timedelta(seconds=1)),
             "refresh": c.cookies["resqmap_refresh"]}.get(kind)
    assert c.get("/api/users/me", headers=bearer(token) if token else {}).status_code == 401


def test_refresh_rotation_and_reuse(member):
    c, _, data = member
    login(c, data)
    first = c.cookies["resqmap_refresh"]
    rotated = c.post("/api/auth/refresh")
    assert rotated.status_code == 200 and c.cookies["resqmap_refresh"] != first
    assert c.post("/api/auth/refresh", headers={"Cookie": "resqmap_refresh="+first}).status_code == 401
    assert c.post("/api/auth/refresh").status_code == 401
    assert c.get("/api/users/me", headers=bearer(rotated.json()["access_token"])).status_code == 401


def test_logout(member):
    c, _, data = member
    auth = bearer(login(c, data).json()["access_token"])
    assert c.post("/api/auth/logout").status_code == 204
    assert c.get("/api/users/me", headers=auth).status_code == 401
    assert c.post("/api/auth/refresh").status_code == 401


def test_profile_and_permissions(member):
    c, _, data = member
    auth = bearer(login(c, data).json()["access_token"])
    assert c.get("/api/users/me", headers=auth).json()["email"] == data["email"]
    assert c.get("/api/admin/users", headers=auth).status_code == 403
    assert c.put("/api/users/me", headers=auth, json={"role": "admin"}).status_code == 422
    assert c.put("/api/users/me", headers=auth, json={"full_name": "New Name"}).json()["full_name"] == "New Name"


def test_password_change(member):
    c, _, data = member
    auth = bearer(login(c, data).json()["access_token"])
    new = token_urlsafe(24)
    assert c.post("/api/users/me/password", headers=auth, json={"current_password": data["password"], "new_password": new}).status_code == 204
    assert login(c, data).status_code == 401
    assert c.get("/api/users/me", headers=auth).status_code == 401
    assert c.post("/api/auth/refresh").status_code == 401
    assert login(c, {**data, "password": new}).status_code == 200


def test_admin_suspension_and_reactivation(member):
    c, factory, data = member
    member_auth = bearer(login(c, data).json()["access_token"])
    old_refresh = c.cookies["resqmap_refresh"]
    admin = {**data, "email": "admin@example.org"}
    with factory() as db:
        db.add(User(full_name="Admin", email=admin["email"], role="admin", password_hash=security.hasher.hash(data["password"])))
        db.commit()
    auth = bearer(login(c, admin).json()["access_token"])
    assert c.get("/api/admin/users", headers=auth).status_code == 200
    assert c.patch("/api/admin/users/1/status", headers=auth, json={"account_status": "suspended"}).status_code == 200
    assert login(c, data).status_code == 403
    assert c.get("/api/users/me", headers=member_auth).status_code == 401
    assert c.patch("/api/admin/users/1/status", headers=auth, json={"account_status": "active"}).status_code == 200
    assert c.post("/api/auth/refresh", headers={"Cookie": "resqmap_refresh="+old_refresh}).status_code == 401
    assert login(c, data).status_code == 200


def test_cross_origin_refresh(member):
    c, _, data = member
    login(c, data)
    assert c.post("/api/auth/refresh", headers={"Origin": "https://elsewhere.example"}).status_code == 403


def test_admin_cli(site, monkeypatch):
    from scripts import create_admin
    c, factory = site
    answers = iter(["Provisioned Admin", "cli@example.org"])
    secret = token_urlsafe(24)
    monkeypatch.setattr("builtins.input", lambda _: next(answers))
    monkeypatch.setattr(create_admin, "getpass", lambda _: secret)
    monkeypatch.setattr(create_admin, "SessionLocal", factory)
    create_admin.main()
    auth = bearer(login(c, {"email": "cli@example.org", "password": secret}).json()["access_token"])
    assert c.get("/api/admin/users/1", headers=auth).status_code == 200
    assert c.patch("/api/admin/users/1/status", headers=auth, json={"account_status": "suspended"}).status_code == 409
