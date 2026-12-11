"""Database engine and session factory (SQLAlchemy 2.0)."""

from collections.abc import Generator
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

engine = create_engine("sqlite:///:memory:") if os.environ.get("RESQMAP_TEST_SQLITE") == "1" else create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_recycle=3600,
    hide_parameters=True,
    connect_args={"connect_timeout": 3, "init_command": "SET time_zone='+00:00'"},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session.

    The session is automatically closed when the request finishes, even if an
    error occurred during the request.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
