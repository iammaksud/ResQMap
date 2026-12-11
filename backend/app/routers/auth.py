from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import trusted_client
from app.schemas.auth import Register, Login, Tokens, UserView
from app.services import auth_service as service

router = APIRouter(prefix="/api/auth", tags=["authentication"])


@router.post("/register", status_code=201, response_model=UserView)
def register(data: Register, db: Session = Depends(get_db)):
    return service.register(db, data)


@router.post("/login", response_model=Tokens, dependencies=[Depends(trusted_client)])
def login(data: Login, response: Response, db: Session = Depends(get_db)):
    return service.login(db, data, response)


@router.post("/refresh", response_model=Tokens, dependencies=[Depends(trusted_client)])
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    user, session = service.refresh_session(db, request.cookies.get(service.COOKIE))
    return service.pair(db, response, user, session)


@router.post("/logout", status_code=204, dependencies=[Depends(trusted_client)])
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(service.COOKIE)
    if token:
        _, session = service.refresh_session(db, token)
        session.revoked_at = datetime.now(UTC).replace(tzinfo=None)
        db.commit()
    response.delete_cookie(service.COOKIE, path=service.COOKIE_PATH)
