from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.resource import NearbyFilters, ResourceFilters, ResourcePage, ResourceView
from app.services import resource_service as service

router = APIRouter(prefix="/api/resources", tags=["resources"])


@router.get("", response_model=ResourcePage)
@router.get("/markers", response_model=ResourcePage)
def resources(filters: Annotated[ResourceFilters, Query()], db: Session = Depends(get_db)):
    return service.list_resources(db, filters)


@router.get("/nearby", response_model=ResourcePage)
def nearby(filters: Annotated[NearbyFilters, Query()], db: Session = Depends(get_db)):
    if filters.latitude is None or filters.radius_km is None:
        raise HTTPException(422, "Latitude, longitude and radius_km are required")
    return service.list_resources(db, filters)


@router.get("/{resource_id}", response_model=ResourceView)
def detail(resource_id: int = Path(gt=0), db: Session = Depends(get_db)):
    return service.view(service.get_resource(db, resource_id))
