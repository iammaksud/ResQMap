from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import optional_principal, principal
from app.models import User
from app.schemas.hazard import UpdateView
from app.schemas.report_update import ReportUpdateCreate
from app.services import report_update_service as service

router = APIRouter(prefix='/api/hazards', tags=['report updates'])
DB = Annotated[Session, Depends(get_db)]
ID = Annotated[int, Path(gt=0, le=2147483647)]


@router.get('/{report_id}/updates', response_model=list[UpdateView])
def history(report_id: ID, db: DB, actor: Annotated[User | None, Depends(optional_principal)]):
    return service.list_updates(db, report_id, actor)


@router.post('/{report_id}/updates', status_code=201, response_model=UpdateView)
def add(report_id: ID, data: ReportUpdateCreate, db: DB, actor: Annotated[User, Depends(principal)]):
    return service.add(db, report_id, data, actor)
