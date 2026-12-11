from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import hasher, matches
from app.dependencies import principal, get_db
from app.models import User
from app.schemas.auth import UserView, Profile, PasswordChange
from app.services.auth_service import revoke_all

router = APIRouter(prefix="/api/users/me", tags=["profile"])


@router.get("", response_model=UserView)
def current(user: User = Depends(principal)):
    return user


@router.put("", response_model=UserView)
def edit(data: Profile, user: User = Depends(principal), db: Session = Depends(get_db)):
    user.full_name = data.full_name
    db.commit()
    return user


@router.post("/password", status_code=204)
def password(data: PasswordChange, user: User = Depends(principal), db: Session = Depends(get_db)):
    if not matches(user.password_hash, data.current_password):
        raise HTTPException(403, "Current password is incorrect")
    if data.current_password == data.new_password:
        raise HTTPException(422, "Choose a different password")
    user.password_hash = hasher.hash(data.new_password)
    revoke_all(db, user.user_id)
    db.commit()


@router.get("/contributions")
def contributions(user: User = Depends(principal)):
    return [{"status": report.status} for report in user.reports]
