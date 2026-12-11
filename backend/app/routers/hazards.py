"""Public hazard maps, authenticated reporting and guarded image delivery."""
from json import JSONDecodeError
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from sqlalchemy.orm import Session
from starlette.datastructures import UploadFile

from app.database.session import get_db
from app.dependencies import optional_principal, principal
from app.models import User
from app.schemas.hazard import HazardCreate, HazardFilters, HazardPage, HazardPatch, HazardView, ImageView, NearbyHazardFilters
from app.services import hazard_service as service, image_service as images

router = APIRouter(prefix='/api/hazards', tags=['hazards'])
DB = Annotated[Session, Depends(get_db)]
Actor = Annotated[User, Depends(principal)]
OptionalActor = Annotated[User | None, Depends(optional_principal)]
ID = Annotated[int, Path(gt=0, le=2147483647)]
CREATE_SCHEMA = HazardCreate.model_json_schema()
MULTIPART_CREATE = {**CREATE_SCHEMA, 'properties': {**CREATE_SCHEMA['properties'], 'image': {'type': 'string', 'format': 'binary'}}}
IMAGE_BODY = {'requestBody': {'required': True, 'content': {'multipart/form-data': {'schema': {
    'type': 'object', 'properties': {'image': {'type': 'string', 'format': 'binary'}}, 'required': ['image'], 'additionalProperties': False}}}}}


def validate_payload(payload):
    try:
        return HazardCreate.model_validate(payload)
    except ValidationError as exc:
        raise RequestValidationError([{**e, 'loc': ('body', *e['loc'])} for e in exc.errors()]) from None


def form_values(form, allowed_fields):
    result, image = {}, None
    seen = set()
    for key, value in form.multi_items():
        if key in seen:
            raise HTTPException(422, 'Duplicate form field')
        seen.add(key)
        if key == 'image' and isinstance(value, UploadFile):
            image = value
        elif key in allowed_fields and isinstance(value, str):
            result[key] = value
        else:
            raise HTTPException(422, 'Unexpected or invalid form field')
    return result, image


@router.get('', response_model=HazardPage)
@router.get('/markers', response_model=HazardPage)
def listing(filters: Annotated[HazardFilters, Query()], db: DB):
    return service.list_reports(db, filters)


@router.get('/nearby', response_model=HazardPage)
def nearby(filters: Annotated[NearbyHazardFilters, Query()], db: DB):
    if filters.latitude is None or filters.radius_km is None:
        raise HTTPException(422, 'Latitude, longitude and radius_km are required')
    return service.list_reports(db, filters)


@router.get('/mine', response_model=HazardPage)
def mine(filters: Annotated[HazardFilters, Query()], db: DB, actor: Actor):
    return service.list_reports(db, filters, actor, scope='mine')


@router.post('', status_code=201, response_model=HazardView, openapi_extra={'requestBody': {'required': True, 'content': {
    'application/json': {'schema': CREATE_SCHEMA}, 'multipart/form-data': {'schema': MULTIPART_CREATE}}}})
async def create(request: Request, db: DB, actor: Actor):
    content_type = request.headers.get('content-type', '').split(';', 1)[0].strip().lower()
    if content_type == 'application/json':
        try:
            raw = await request.json()
        except (JSONDecodeError, UnicodeDecodeError, RecursionError):
            raise HTTPException(422, 'Invalid JSON body') from None
        data = validate_payload(raw)
        return await run_in_threadpool(service.create, db, data, actor)
    if content_type == 'multipart/form-data':
        async with request.form(max_files=1, max_fields=8) as form:
            values, image = form_values(form, set(HazardCreate.model_fields))
            data = validate_payload(values)
            prepared = await run_in_threadpool(images.prepare, image) if image is not None else None
            return await run_in_threadpool(service.create, db, data, actor, prepared)
    raise HTTPException(415, 'Use application/json or multipart/form-data')


@router.get('/{report_id}', response_model=HazardView)
def detail(report_id: ID, db: DB, actor: OptionalActor):
    return service.detail(db, report_id, actor)


@router.patch('/{report_id}', response_model=HazardView)
def edit(report_id: ID, data: HazardPatch, db: DB, actor: Actor):
    return service.edit(db, report_id, data, actor)


@router.get('/{report_id}/images', response_model=list[ImageView])
def image_list(report_id: ID, db: DB, actor: OptionalActor):
    return images.listing(db, report_id, actor)


@router.post('/{report_id}/images', status_code=201, response_model=ImageView, openapi_extra=IMAGE_BODY)
async def upload(report_id: ID, request: Request, db: DB, actor: Actor):
    # Check permissions before decoding a possibly expensive image; the service rechecks under lock.
    def authorize():
        service.permitted_edit(service.get_report(db, report_id, actor), actor)
    await run_in_threadpool(authorize)
    if request.headers.get('content-type', '').split(';', 1)[0].strip().lower() != 'multipart/form-data':
        raise HTTPException(415, 'Use multipart/form-data')
    async with request.form(max_files=1, max_fields=1) as form:
        _, image = form_values(form, set())
        if image is None:
            raise HTTPException(422, 'Image is required')
        prepared = await run_in_threadpool(images.prepare, image)
        return await run_in_threadpool(images.add, db, report_id, actor, prepared)


@router.get('/{report_id}/images/{image_id}', response_class=Response,
            responses={200: {'content': {m: {'schema': {'type': 'string', 'format': 'binary'}} for m in ('image/jpeg', 'image/png', 'image/webp')}}})
def image_content(report_id: ID, image_id: ID, db: DB, actor: OptionalActor):
    return images.access(db, report_id, image_id, actor)


@router.delete('/{report_id}/images/{image_id}', status_code=204)
def remove_image(report_id: ID, image_id: ID, db: DB, actor: Actor):
    images.delete(db, report_id, image_id, actor)
    return Response(status_code=204)
