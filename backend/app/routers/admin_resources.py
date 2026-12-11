from typing import Annotated
from fastapi import APIRouter, Depends, Path, Query, Response
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.dependencies import require_admin
from app.models import User
from app.schemas.resource import Activation, Availability, ResourceCreate, ResourceFilters, ResourcePage, ResourceUpdate, ResourceView
from app.services import resource_service as service

router = APIRouter(prefix="/api/admin/resources", tags=["admin resources"], dependencies=[Depends(require_admin)])
DB = Annotated[Session, Depends(get_db)]
Admin = Annotated[User, Depends(require_admin)]
ID = Annotated[int, Path(gt=0)]


@router.get("", response_model=ResourcePage)
def resources(filters: Annotated[ResourceFilters, Query()], db: DB):
    return service.list_resources(db, filters, public=False)


@router.post("", status_code=201, response_model=ResourceView)
def create(data: ResourceCreate, db: DB, actor: Admin):
    return service.create(db, data, actor)


@router.get("/{resource_id}", response_model=ResourceView)
def detail(resource_id: ID, db: DB):
    return service.view(service.get_resource(db, resource_id, public=False))


@router.patch("/{resource_id}", response_model=ResourceView)
def update(resource_id: ID, data: ResourceUpdate, db: DB, actor: Admin):
    return service.update(db, resource_id, data.model_dump(exclude_unset=True), actor)


@router.put("/{resource_id}", response_model=ResourceView)
def replace(resource_id: ID, data: ResourceCreate, db: DB, actor: Admin):
    return service.update(db, resource_id, data.model_dump(), actor)


@router.patch("/{resource_id}/activation", response_model=ResourceView)
def activation(resource_id: ID, data: Activation, db: DB, actor: Admin):
    return service.update(db, resource_id, data.model_dump(), actor, "activate_resource" if data.is_active else "deactivate_resource")


@router.patch("/{resource_id}/availability", response_model=ResourceView)
def availability(resource_id: ID, data: Availability, db: DB, actor: Admin):
    return service.update(db, resource_id, data.model_dump(), actor, "update_resource_availability")


@router.delete("/{resource_id}", status_code=204)
def delete(resource_id: ID, db: DB, actor: Admin):
    service.delete(db, resource_id, actor)
    return Response(status_code=204)
