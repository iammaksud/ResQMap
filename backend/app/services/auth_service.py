from datetime import UTC, datetime, timedelta
from secrets import compare_digest, token_urlsafe

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError

from app.core import security
from app.core.config import settings
from app.models import AuthSession, User
from app.schemas.auth import Tokens, UserView

COOKIE = "resqmap_refresh"
COOKIE_PATH = "/api/auth"


def register(db, data, role="user"):
    user = User(full_name=data.full_name, email=str(data.email).lower(),
                password_hash=security.hasher.hash(data.password), role=role)
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered") from None
    return user


def pair(db, response, user, session):
    expiry = session.expires_at.replace(tzinfo=UTC)
    refresh = security.issue("refresh", user.user_id, session.session_id, expiry)
    session.refresh_token_hash = security.digest(refresh)
    now = datetime.now(UTC)
    access = security.issue("access", user.user_id, session.session_id,
                            min(expiry, now + timedelta(minutes=settings.jwt_access_token_expire_minutes)))
    result = Tokens(access_token=access, user=UserView.model_validate(user))
    db.commit()
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(COOKIE, refresh, httponly=True, secure=not settings.is_development,
                        samesite="strict", path=COOKIE_PATH, max_age=int((expiry-now).total_seconds()))
    return result


def login(db, data, response):
    user = db.scalar(select(User).where(User.email == str(data.email).lower()).with_for_update())
    valid = security.matches(user.password_hash if user else security.dummy_hash, data.password)
    if not valid or not user:
        raise security.unauthorized()
    if user.account_status != "active":
        raise HTTPException(403, "Account suspended")
    session = AuthSession(user_id=user.user_id, refresh_token_hash=security.digest(token_urlsafe(32)),
                          expires_at=datetime.now(UTC).replace(tzinfo=None) + timedelta(days=7))
    db.add(session)
    db.flush()
    return pair(db, response, user, session)


def refresh_session(db, token):
    claims = security.decode(token or "", "refresh")
    user = db.scalar(select(User).where(User.user_id == int(claims["sub"])).with_for_update())
    session = db.scalar(select(AuthSession).where(AuthSession.session_id == claims["sid"]).with_for_update())
    now = datetime.now(UTC).replace(tzinfo=None)
    if not user or user.account_status != "active" or not session or session.user_id != user.user_id or session.revoked_at or session.expires_at <= now:
        raise security.unauthorized()
    if not compare_digest(session.refresh_token_hash, security.digest(token)):
        session.revoked_at = now
        db.commit()
        raise security.unauthorized()
    return user, session


def revoke_all(db, uid):
    db.execute(update(AuthSession).where(AuthSession.user_id == uid, AuthSession.revoked_at.is_(None))
               .values(revoked_at=datetime.now(UTC).replace(tzinfo=None)))
