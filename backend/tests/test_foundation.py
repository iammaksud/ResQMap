from unittest.mock import patch

from alembic import command
from alembic.config import Config
from alembic.operations import Operations
from alembic.migration import MigrationContext
from fastapi.testclient import TestClient
import sqlalchemy as sa
from sqlalchemy.orm import configure_mappers
from importlib import import_module


def test_foundation(tmp_path, monkeypatch):
    import os
    if "DB_PASSWORD" not in os.environ:
        monkeypatch.setenv("DB_PASSWORD", "test-only")
    from app.main import app
    from app.database.base import Base
    from app import models

    configure_mappers()
    db = sa.create_engine("sqlite:///" + str(tmp_path / "foundation.db"))
    config = Config("alembic.ini")
    config.attributes["engine"] = db
    command.upgrade(config, "head")
    command.upgrade(config, "head")
    assert set(sa.inspect(db).get_table_names()) == set(Base.metadata.tables) | {"alembic_version"}
    with db.begin() as conn:
        seed = import_module("runpy").run_path("alembic/versions/0002_seed_categories.py")
        with Operations.context(MigrationContext.configure(conn)):
            seed["upgrade"]()
        for table, count in [("resource_categories", 6), ("hazard_categories", 5)]:
            assert conn.scalar(sa.select(sa.func.count()).select_from(Base.metadata.tables[table])) == count
        assert conn.scalar(sa.text("select version_num from alembic_version")) == "0003"
    with TestClient(app) as client, patch("app.main.engine", db):
        assert client.get("/api/health").json()["status"] == "ok"
        assert client.get("/api/ready").json() == {"status": "ready"}
        with patch.object(db, "connect", side_effect=sa.exc.SQLAlchemyError()):
            assert client.get("/api/ready").status_code == 503


def test_mysql_foundation():
    """Run explicitly against an already provisioned, dedicated MySQL test schema."""
    import os
    import pytest

    if os.environ.get("RESQMAP_TEST_MYSQL") != "1":
        pytest.skip("Set RESQMAP_TEST_MYSQL=1 to run against a dedicated MySQL test database")
    from app.database.session import engine
    from app.main import app
    from app.database.base import Base
    from app import models

    assert engine.url.database.endswith("_test")
    with engine.connect() as connection:
        assert connection.scalar(sa.text("SELECT VERSION()")).startswith("8.")
    config = Config("alembic.ini")
    command.upgrade(config, "head")
    command.upgrade(config, "head")
    assert set(Base.metadata.tables) <= set(sa.inspect(engine).get_table_names())
    with engine.connect() as connection:
        assert connection.scalar(sa.text("SELECT COUNT(*) FROM resource_categories")) == 6
        assert connection.scalar(sa.text("SELECT COUNT(*) FROM hazard_categories")) == 5
    with TestClient(app) as client:
        assert client.get("/api/ready").status_code == 200


def test_activation_migration_preserves_existing_resources(tmp_path):
    db = sa.create_engine("sqlite:///" + str(tmp_path / "migration.db"))
    config = Config("alembic.ini")
    config.attributes["engine"] = db
    command.upgrade(config, "0002")
    with db.begin() as connection:
        connection.execute(sa.text("INSERT INTO users (user_id, full_name, email, password_hash, role) VALUES (1, 'Test admin', 'admin@example.org', 'not-a-real-hash', 'admin')"))
        connection.execute(sa.text("INSERT INTO emergency_resources (resource_id, category_id, name, address, latitude, longitude, status, created_by, updated_by) VALUES (1, 1, 'Legacy test resource', 'Test address', 23.75, 90.4, 'unavailable', 1, 1)"))
        connection.execute(sa.text("INSERT INTO emergency_resources (resource_id, category_id, name, address, latitude, longitude, status, created_by, updated_by, deleted_at) VALUES (2, 1, 'Deleted test resource', 'Test address', 23.75, 90.4, 'available', 1, 1, CURRENT_TIMESTAMP)"))
    command.upgrade(config, "head")
    with db.connect() as connection:
        row = connection.execute(sa.text("SELECT name, status, is_active FROM emergency_resources WHERE resource_id=1")).one()
        assert tuple(row) == ("Legacy test resource", "unavailable", 1)
        assert connection.scalar(sa.text("SELECT is_active FROM emergency_resources WHERE resource_id=2")) == 0
    db.dispose()
