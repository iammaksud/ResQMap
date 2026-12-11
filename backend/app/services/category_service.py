from fastapi import HTTPException
from sqlalchemy import select
from app.models import ResourceCategory

APPROVED = ("shelter", "medical", "water", "food", "charging", "evacuation")


def categories(db):
    return list(db.scalars(select(ResourceCategory).where(ResourceCategory.slug.in_(APPROVED)).order_by(ResourceCategory.category_id)))


def category(db, category_id):
    result = db.scalar(select(ResourceCategory).where(ResourceCategory.category_id == category_id, ResourceCategory.slug.in_(APPROVED)))
    if result is None:
        raise HTTPException(404, "Resource category not found")
    return result
