from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import optional_principal, principal
from app.models import User
from app.schemas.hazard import VoteCounts
from app.schemas.verification import ConfirmCreate, FlagCreate, VerificationCreate, VerificationResult
from app.services import verification_service as service

router = APIRouter(prefix='/api/hazards', tags=['community verification'])
DB = Annotated[Session, Depends(get_db)]
Actor = Annotated[User, Depends(principal)]
ID = Annotated[int, Path(gt=0, le=2147483647)]


@router.get('/{report_id}/verifications', response_model=VoteCounts)
def counts(report_id: ID, db: DB, actor: Annotated[User | None, Depends(optional_principal)]):
    return service.counts(db, report_id, actor)


@router.post('/{report_id}/verifications', status_code=201, response_model=VerificationResult)
def submit(report_id: ID, data: VerificationCreate, db: DB, actor: Actor):
    return service.submit(db, report_id, data.verification_type, data.comment, actor)


@router.post('/{report_id}/confirm', status_code=201, response_model=VerificationResult)
def confirm(report_id: ID, db: DB, actor: Actor, data: ConfirmCreate | None = None):
    return service.submit(db, report_id, 'confirm', None, actor)


@router.post('/{report_id}/flag', status_code=201, response_model=VerificationResult)
def flag(report_id: ID, db: DB, actor: Actor, data: FlagCreate | None = None):
    return service.submit(db, report_id, 'flag', data.comment if data else None, actor)
