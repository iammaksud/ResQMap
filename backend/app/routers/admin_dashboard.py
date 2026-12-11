"""Administrator overview and centralized activity endpoints."""
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.dependencies import get_db, require_admin
from app.schemas.admin import ActivityFilters, ActivityPage, ActivityView, DashboardView
from app.services import activity_log_service, dashboard_service

router = APIRouter(prefix='/api/admin', tags=['admin dashboard'], dependencies=[Depends(require_admin)])
DB = Annotated[Session, Depends(get_db)]


@router.get('/dashboard', response_model=DashboardView)
def dashboard(db: DB, recent_limit: int = Query(6, ge=1, le=50)):
    return dashboard_service.overview(db, recent_limit)


@router.get('/activity-logs', response_model=ActivityPage)
def activity(filters: Annotated[ActivityFilters, Query()], db: DB):
    return activity_log_service.listing(db, filters)


@router.get('/activity-logs/{log_id}', response_model=ActivityView)
def activity_detail(log_id: Annotated[int, Path(gt=0, le=2147483647)], db: DB):
    return activity_log_service.detail(db, log_id)
