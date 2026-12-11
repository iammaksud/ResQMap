"""Database-backed operations overview; never uses sample records."""
from datetime import timedelta

from sqlalchemy import and_, func, or_, select

from app.core.config import settings
from app.models import EmergencyResource, HazardCategory, HazardReport, ResourceCategory, User
from app.services import activity_log_service, hazard_service


def count(db, model, *conditions):
    return db.scalar(select(func.count()).select_from(model).where(*conditions))


def groups(db, category, key, report_key, count_key, *conditions):
    stmt = select(key, category.category_name, category.marker_icon, func.count(count_key)).outerjoin(
        count_key.class_, and_(key == report_key, *conditions)).group_by(key, category.category_name, category.marker_icon).order_by(key)
    return [dict(category_id=i, category_name=n, marker_icon=m, count=c) for i, n, m, c in db.execute(stmt)]


def overview(db, limit):
    statuses = dict.fromkeys(hazard_service.PUBLIC_STATUSES + ('archived', 'removed'), 0)
    statuses.update(dict(db.execute(select(HazardReport.status, func.count()).group_by(HazardReport.status)).all()))
    visible = EmergencyResource.deleted_at.is_(None)
    recent = db.execute(select(HazardReport, HazardCategory, User).join(HazardCategory, HazardReport.hazard_category_id == HazardCategory.hazard_category_id)
                        .join(User, HazardReport.user_id == User.user_id).order_by(HazardReport.reported_at.desc(), HazardReport.report_id.desc()).limit(limit)).all()
    counts = hazard_service.counts_for(db, [r.report_id for r, _, _ in recent])
    return dict(total_users=count(db, User), active_users=count(db, User, User.account_status == 'active'),
        suspended_users=count(db, User, User.account_status == 'suspended'), admin_users=count(db, User, User.role == 'admin'),
        active_admins=count(db, User, User.role == 'admin', User.account_status == 'active'),
        total_resources=count(db, EmergencyResource, visible), active_resources=count(db, EmergencyResource, visible, EmergencyResource.is_active.is_(True)),
        available_resources=count(db, EmergencyResource, visible, EmergencyResource.is_active.is_(True), EmergencyResource.status == 'available'),
        total_reports=sum(statuses.values()), pending_reports=statuses['pending'], verified_reports=statuses['verified'],
        flagged_reports=statuses['flagged'], under_review_reports=statuses['under_review'], resolved_reports=statuses['archived'],
        removed_reports=statuses['removed'], public_reports=sum(statuses[s] for s in hazard_service.PUBLIC_STATUSES),
        review_queue_count=sum(statuses[s] for s in ('pending', 'flagged', 'under_review')),
        outdated_reports=count(db, HazardReport, or_(HazardReport.status == 'outdated',
            HazardReport.status.in_(hazard_service.STALE_CANDIDATES) & (HazardReport.last_updated_at < hazard_service.now() - timedelta(hours=settings.outdated_after_hours)))),
        reports_by_status=statuses,
        resources_by_category=groups(db, ResourceCategory, ResourceCategory.category_id, EmergencyResource.category_id, EmergencyResource.resource_id, visible),
        hazards_by_category=groups(db, HazardCategory, HazardCategory.hazard_category_id, HazardReport.hazard_category_id, HazardReport.report_id),
        recent_users=list(db.scalars(select(User).order_by(User.created_at.desc(), User.user_id.desc()).limit(limit))),
        recent_reports=[dict(report_id=r.report_id, hazard_category_id=c.hazard_category_id, category_name=c.category_name,
            marker_icon=c.marker_icon, description=r.description, status=r.status, reported_at=r.reported_at,
            user_id=u.user_id, reporter_name=u.full_name, confirm_count=counts[r.report_id]['confirm_count'],
            flag_count=counts[r.report_id]['flag_count']) for r,c,u in recent],
        recent_activity=activity_log_service.recent(db, limit))
