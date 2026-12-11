from math import ceil
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from app.dependencies import require_admin, get_db
from app.models import User, ActivityLog, HazardReport
from app.schemas.auth import UserView, Status, UserSummary, UserDetail
from app.services.auth_service import revoke_all
from app.schemas.admin import RoleChange, UserFilters, UserPage

router = APIRouter(prefix="/api/admin/users", tags=["admin users"], dependencies=[Depends(require_admin)])


def user_page(db, f):
    count = select(func.count(HazardReport.report_id)).where(HazardReport.user_id == User.user_id).scalar_subquery()
    stmt = select(User, count)
    if f.role:
        stmt = stmt.where(User.role == f.role)
    if f.account_status:
        stmt = stmt.where(User.account_status == f.account_status)
    for word in (f.search or '').split():
        stmt = stmt.where(or_(*(func.lower(c).contains(word.lower(), autoescape=True) for c in
            (User.full_name, User.email, cast(User.user_id, String(20))))))
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    size = f.page_size or f.limit
    offset = ((f.page or 1) - 1) * size if f.page is not None or f.page_size is not None else f.offset
    rows = db.execute(stmt.order_by(User.user_id).offset(offset).limit(size))
    return dict(items=[{**UserView.model_validate(user).model_dump(), 'report_count': n} for user, n in rows],
                total=total, page=offset // size + 1, page_size=size, total_pages=ceil(total / size))


@router.get('', response_model=list[UserSummary])
def users(filters: Annotated[UserFilters, Query()], db: Session = Depends(get_db)):
    return user_page(db, filters)['items']


@router.get('/paginated', response_model=UserPage)
def paginated(filters: Annotated[UserFilters, Query()], db: Session = Depends(get_db)):
    return user_page(db, filters)


@router.get("/{uid}", response_model=UserDetail)
def detail(uid: int, db: Session = Depends(get_db)):
    target = db.get(User, uid)
    if target is None:
        raise HTTPException(404, "User not found")
    reports = [
        dict(report_id=r.report_id, description=r.description, category_name=r.category.category_name,
             marker_icon=r.category.marker_icon, status=r.status, reported_at=r.reported_at,
             confirm_count=sum(v.verification_type == "confirm" for v in r.verifications),
             flag_count=sum(v.verification_type == "flag" for v in r.verifications))
        for r in target.reports
    ]
    logs = db.scalars(select(ActivityLog).where(ActivityLog.target_type == "user", ActivityLog.target_id == uid)
                      .order_by(ActivityLog.log_id.desc()))
    activity = [dict(log_id=l.log_id, action_time=l.created_at, admin_name=l.actor.full_name,
                     action_type=l.action_type, target_type=l.target_type, target_id=uid,
                     target_name=l.target_name) for l in logs]
    return dict(**UserView.model_validate(target).model_dump(), reports=reports,
                report_count=len(reports), activity_logs=activity)


def locked_target(db, uid):
    # Current locking read of active admins; concurrent MySQL deadlocks fail closed.
    admins = list(db.scalars(select(User).where(User.role == 'admin', User.account_status == 'active')
                             .order_by(User.user_id).with_for_update().execution_options(populate_existing=True)))
    target = db.scalar(select(User).where(User.user_id == uid).with_for_update().execution_options(populate_existing=True))
    if target is None:
        raise HTTPException(404, 'User not found')
    return target, admins


def protect_last(target, admins):
    if target.role == 'admin' and target.account_status == 'active' and len(admins) <= 1:
        raise HTTPException(409, 'Cannot remove the last active administrator')


def audit_change(db, actor, target, action, field, before, after):
    db.add(ActivityLog(admin_id=actor.user_id, action_type=action, target_type='user',
        target_id=target.user_id, target_name=target.full_name,
        before_values={field: before}, after_values={field: after}))


@router.patch('/{uid}/status', response_model=UserView)
def status(uid: int, data: Status, actor: User = Depends(require_admin), db: Session = Depends(get_db)):
    target, admins = locked_target(db, uid)
    if target.user_id == actor.user_id and data.account_status == 'suspended':
        raise HTTPException(409, 'You cannot suspend your own account')
    if target.account_status != data.account_status:
        before = target.account_status
        if data.account_status == 'suspended':
            protect_last(target, admins)
        target.account_status = data.account_status
        suspended = target.account_status == 'suspended'
        if suspended:
            revoke_all(db, uid)
        audit_change(db, actor, target, 'suspend_user' if suspended else 'activate_user',
                     'account_status', before, data.account_status)
        db.commit()
    return target


@router.patch('/{uid}/role', response_model=UserView)
def role(uid: int, data: RoleChange, actor: User = Depends(require_admin), db: Session = Depends(get_db)):
    target, admins = locked_target(db, uid)
    if target.role != data.role:
        if target.user_id == actor.user_id:
            raise HTTPException(409, 'You cannot change your own role')
        if data.role == 'user':
            protect_last(target, admins)
        elif target.account_status != 'active':
            raise HTTPException(409, 'Reactivate the account before granting administrator privileges')
        before = target.role
        target.role = data.role
        revoke_all(db, uid)
        audit_change(db, actor, target, 'change_user_role', 'role', before, data.role)
        db.commit()
    return target
