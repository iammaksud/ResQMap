from datetime import UTC, datetime

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import decode, unauthorized
from app.database.session import get_db
from app.models import AuthSession, User

bearer = HTTPBearer(auto_error=False)


def trusted_client(request: Request):
    origin = request.headers.get("origin")
    if request.headers.get("X-ResQMap-Client") != "web" or (origin and origin != settings.frontend_origin):
        raise HTTPException(403, "Invalid request origin or client header")


def principal(credentials: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(get_db)):
    if credentials is None:
        raise unauthorized()
    claims = decode(credentials.credentials, "access")
    user = db.scalar(select(User).where(User.user_id == int(claims["sub"])).with_for_update())
    session = db.get(AuthSession, claims["sid"])
    if not user or not session or session.user_id != user.user_id or session.revoked_at or session.expires_at <= datetime.now(UTC).replace(tzinfo=None):
        raise unauthorized()
    if user.account_status != "active":
        raise HTTPException(403, "Account suspended")
    return user


def require_admin(user: User = Depends(principal)):
    if user.role != "admin":
        raise HTTPException(403, "Administrator access required")
    return user


def optional_principal(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)):
    """Anonymous read access; a supplied bearer token must still be valid."""
    if credentials is None:
        return None
    return principal(credentials, db)
