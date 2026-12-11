from datetime import UTC, datetime, timedelta
from hashlib import sha256
from secrets import token_urlsafe

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import HTTPException

from app.core.config import settings

hasher = PasswordHasher()
dummy_hash = hasher.hash(token_urlsafe(32))


def matches(encoded, plain):
    try:
        return hasher.verify(encoded, plain)
    except (VerificationError, InvalidHashError):
        return False


def digest(token):
    return sha256(token.encode()).hexdigest()


def issue(kind, uid, sid, expiry):
    now = datetime.now(UTC)
    claims = dict(iss="resqmap", aud="resqmap-api", sub=str(uid), sid=sid,
                  typ=kind, jti=token_urlsafe(32), iat=now, exp=expiry)
    return jwt.encode(claims, settings.jwt_secret_key.get_secret_value(), algorithm="HS256")


def decode(token, kind):
    try:
        claims = jwt.decode(token, settings.jwt_secret_key.get_secret_value(), algorithms=["HS256"],
                            issuer="resqmap", audience="resqmap-api",
                            options={"require": ["sub", "sid", "typ", "exp", "iat", "jti"]})
        if claims["typ"] != kind or type(claims["sid"]) is not int or not claims["sub"].isdigit():
            raise ValueError
        return claims
    except (jwt.InvalidTokenError, ValueError, AttributeError):
        raise unauthorized() from None


def unauthorized():
    return HTTPException(401, "Invalid or expired credentials", headers={"WWW-Authenticate": "Bearer"})
