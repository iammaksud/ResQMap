"""Read administrative history without returning raw audit payloads."""
from math import ceil

from fastapi import HTTPException
from sqlalchemy import String, cast, func, or_, select

from app.models import ActivityLog, User

# Only known, non-secret scalar state fields are exposed, even for legacy logs.
SAFE_FIELDS = {'role': {'user', 'admin'}, 'account_status': {'active', 'suspended'},
               'status': {'available', 'unavailable', 'pending', 'verified', 'flagged',
                          'under_review', 'outdated', 'archived', 'removed'}}


def safe_values(payload):
    if not isinstance(payload, dict):
        return None
    result = {}
    for key, value in payload.items():
        if key in SAFE_FIELDS and isinstance(value, str) and value in SAFE_FIELDS[key]:
            result[key] = value
        elif key == 'is_active' and isinstance(value, bool):
            result[key] = value
        elif key in {'category_id', 'hazard_category_id', 'image_id', 'resource_id', 'report_id'} and type(value) is int:
            result[key] = value
    return result


def view(row, name):
    return dict(log_id=row.log_id, admin_id=row.admin_id, admin_name=name,
                action_type=row.action_type, target_type=row.target_type, target_id=row.target_id,
                target_name=row.target_name, action_time=row.created_at,
                before_values=safe_values(row.before_values), after_values=safe_values(row.after_values))


def base():
    return select(ActivityLog, User.full_name).join(User, User.user_id == ActivityLog.admin_id)


def recent(db, limit):
    return [view(row, name) for row, name in db.execute(base().order_by(ActivityLog.created_at.desc(), ActivityLog.log_id.desc()).limit(limit))]


def listing(db, f):
    stmt = base()
    for value, col in ((f.admin_id, ActivityLog.admin_id), (f.admin_name, User.full_name),
                       (f.action_type, ActivityLog.action_type), (f.target_type, ActivityLog.target_type)):
        if value is not None:
            stmt = stmt.where(col == value)
    if f.date_from:
        stmt = stmt.where(ActivityLog.created_at >= f.date_from)
    if f.date_to:
        stmt = stmt.where(ActivityLog.created_at <= f.date_to)
    for word in (f.search or '').split():
        stmt = stmt.where(or_(*(func.lower(c).contains(word.lower(), autoescape=True) for c in
            (ActivityLog.target_name, User.full_name, cast(ActivityLog.target_id, String(20))))))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.execute(stmt.order_by(ActivityLog.created_at.desc(), ActivityLog.log_id.desc())
                      .offset((f.page - 1) * f.page_size).limit(f.page_size))
    return dict(items=[view(row, name) for row, name in rows], total=total, page=f.page,
                page_size=f.page_size, total_pages=ceil(total / f.page_size))


def detail(db, log_id):
    result = db.execute(base().where(ActivityLog.log_id == log_id)).one_or_none()
    if result is None:
        raise HTTPException(404, 'Activity log not found')
    return view(*result)
