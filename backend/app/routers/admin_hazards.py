from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.dependencies import require_admin
from app.models import User
from app.schemas.hazard import AdminHazardView, HazardActivityView, AdminHazardFilters, HazardPage, AdminOutdatedFilters, StatusChange, VerificationView
from app.services import hazard_service as service

router = APIRouter(prefix='/api/admin/hazards', tags=['admin hazards'], dependencies=[Depends(require_admin)])
DB = Annotated[Session, Depends(get_db)]
Admin = Annotated[User, Depends(require_admin)]
ID = Annotated[int, Path(gt=0, le=2147483647)]


@router.get('', response_model=HazardPage)
def listing(filters: Annotated[AdminHazardFilters, Query()], db: DB, actor: Admin):
    return service.list_reports(db, filters, actor, scope='admin')


@router.get('/outdated', response_model=HazardPage)
def outdated(filters: Annotated[AdminOutdatedFilters, Query()], db: DB, actor: Admin):
    return service.list_reports(db, filters, actor, scope='admin', outdated=True)


@router.get('/{report_id}', response_model=AdminHazardView)
def detail(report_id: ID, db: DB, actor: Admin):
    return service.detail(db, report_id, actor, admin=True)


@router.get('/{report_id}/verifications', response_model=list[VerificationView])
def verifications(report_id: ID, db: DB, actor: Admin):
    service.get_report(db, report_id, actor, admin_only=True)
    return service.vote_history(db, report_id)


@router.patch('/{report_id}/status', response_model=AdminHazardView)
def moderate(report_id: ID, data: StatusChange, db: DB, actor: Admin):
    return service.moderate(db, report_id, data.status, actor, data.reason)


@router.delete('/{report_id}', status_code=204)
def remove(report_id: ID, db: DB, actor: Admin):
    service.moderate(db, report_id, 'removed', actor)
    return Response(status_code=204)


@router.get('/{report_id}/activity', response_model=list[HazardActivityView])
def activity(report_id: ID, db: DB, actor: Admin):
    return service.activity_history(db, report_id, actor)
