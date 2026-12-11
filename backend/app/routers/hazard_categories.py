from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.hazard import HazardCategoryView
from app.services import hazard_service as service

router = APIRouter(prefix='/api/hazard-categories', tags=['hazard categories'])
DB = Annotated[Session, Depends(get_db)]


@router.get('', response_model=list[HazardCategoryView])
def list_categories(db: DB):
    return [service.category_view(c) for c in service.approved_categories(db)]


@router.get('/{category_id}', response_model=HazardCategoryView)
def detail(category_id: Annotated[int, Path(gt=0, le=2147483647)], db: DB):
    return service.category_view(service.category(db, category_id))
