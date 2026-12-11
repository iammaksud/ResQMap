from datetime import UTC, datetime
from math import ceil, degrees
from fastapi import HTTPException
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import joinedload
from app.models import ActivityLog, EmergencyResource as Resource, ResourceCategory
from app.schemas.resource import ResourceView
from app.services.category_service import APPROVED, category
from app.utils.geo import EARTH_RADIUS_KM, distance_km


def view(row, distance=None):
    return ResourceView(**{key: getattr(row, key) for key in ResourceView.model_fields if key not in {"category_name", "marker_icon", "distance_km"}}, category_name=row.category.category_name, marker_icon=row.category.marker_icon, distance_km=distance)


def base(public):
    stmt = select(Resource).join(Resource.category).options(joinedload(Resource.category)).where(Resource.deleted_at.is_(None), ResourceCategory.slug.in_(APPROVED))
    if public:
        stmt = stmt.where(Resource.is_active.is_(True), Resource.status == "available")
    return stmt


def get_resource(db, resource_id, public=True, lock=False):
    stmt = base(public).where(Resource.resource_id == resource_id)
    if lock:
        stmt = stmt.with_for_update()
    row = db.scalar(stmt)
    if row is None:
        raise HTTPException(404, "Resource not found")
    return row


def list_resources(db, filters, public=True):
    f = filters
    stmt = base(public)
    if f.category_id:
        stmt = stmt.where(Resource.category_id.in_(f.category_id))
    if f.status:
        stmt = stmt.where(Resource.status == f.status)
    if f.is_active is not None:
        stmt = stmt.where(Resource.is_active == f.is_active)
    search_columns = [Resource.name, Resource.address, ResourceCategory.category_name]
    if not public:
        search_columns.extend([Resource.contact_info, cast(Resource.resource_id, String(12))])
    for word in (f.search or "").split():
        stmt = stmt.where(or_(*(func.lower(col).contains(word.lower(), autoescape=True) for col in search_columns)))
    for value, col in ((f.name, Resource.name), (f.location, Resource.address)):
        if value:
            stmt = stmt.where(func.lower(col).contains(value.lower(), autoescape=True))
    offset = (f.page - 1) * f.page_size
    if f.latitude is not None:
        # Exact Haversine filtering in Python, portable across SQLite and MySQL.
        pairs = []
        if f.radius_km is not None:
            # Latitude-only bounding box is conservative even near poles or the date line.
            delta = degrees(f.radius_km / EARTH_RADIUS_KM) + 1e-9
            stmt = stmt.where(Resource.latitude.between(max(-90, f.latitude - delta), min(90, f.latitude + delta)))
        for row in db.scalars(stmt.execution_options(yield_per=500)):
            distance = distance_km(f.latitude, f.longitude, float(row.latitude), float(row.longitude))
            if f.radius_km is None or distance <= f.radius_km:
                pairs.append((row, distance))
        key = {"distance": lambda p: p[1], "name": lambda p: p[0].name.casefold(), "created_at": lambda p: p[0].created_at}[f.sort_by]
        pairs.sort(key=lambda p: p[0].resource_id)
        pairs.sort(key=key, reverse=f.sort_order == "desc")
        total = len(pairs)
        items = [view(row, round(distance, 6)) for row, distance in pairs[offset:offset + f.page_size]]
    else:
        total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
        col = func.lower(Resource.name) if f.sort_by == "name" else Resource.created_at
        order = col.desc() if f.sort_order == "desc" else col.asc()
        items = [view(row) for row in db.scalars(stmt.order_by(order, Resource.resource_id).offset(offset).limit(f.page_size))]
    return dict(items=items, total=total, page=f.page, page_size=f.page_size, total_pages=ceil(total / f.page_size))


def audit(db, row, actor, action, before, after):
    db.add(ActivityLog(admin_id=actor.user_id, action_type=action, target_type="resource", target_id=row.resource_id, target_name=row.name, before_values=before, after_values=after))


def create(db, data, actor):
    category(db, data.category_id)
    row = Resource(**data.model_dump(), created_by=actor.user_id, updated_by=actor.user_id)
    db.add(row)
    db.flush()
    db.refresh(row)
    result = view(row)
    audit(db, row, actor, "create_resource", None, result.model_dump(mode="json"))
    db.commit()
    return result


def update(db, resource_id, changes, actor, action="update_resource"):
    row = get_resource(db, resource_id, public=False, lock=True)
    before = view(row).model_dump(mode="json")
    if "category_id" in changes:
        category(db, changes["category_id"])
    for key, value in changes.items():
        setattr(row, key, value)
    row.updated_by = actor.user_id
    row.updated_at = datetime.now(UTC).replace(tzinfo=None)
    db.flush()
    db.refresh(row)
    result = view(row)
    audit(db, row, actor, action, before, result.model_dump(mode="json"))
    db.commit()
    return result


def delete(db, resource_id, actor):
    row = get_resource(db, resource_id, public=False, lock=True)
    before = view(row).model_dump(mode="json")
    row.deleted_at = datetime.now(UTC).replace(tzinfo=None)
    row.updated_at = row.deleted_at
    row.updated_by = actor.user_id
    row.is_active = False
    audit(db, row, actor, "delete_resource", before, {"deleted_at": row.deleted_at.isoformat(), "is_active": False})
    db.commit()
