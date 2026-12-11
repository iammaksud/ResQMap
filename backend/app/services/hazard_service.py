"""Hazard visibility, geographic queries, lifecycle and immutable history."""
import json
from datetime import UTC, datetime, timedelta
from math import ceil, degrees

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import joinedload, selectinload

from app.core.config import settings
from app.models import ActivityLog, HazardCategory, HazardReport, ReportUpdate, User, Verification
from app.utils.geo import EARTH_RADIUS_KM, distance_km

APPROVED = ('flooded-road', 'blocked-route', 'damaged-bridge', 'fire', 'unsafe-area')
PUBLIC_STATUSES = ('pending', 'verified', 'flagged', 'under_review', 'outdated')
CLOSED_STATUSES = ('archived', 'removed')
STALE_CANDIDATES = ('pending', 'verified')
STATUS_ALIASES = {'resolved': 'archived', 'rejected': 'removed', 'expired': 'outdated'}
TRANSITIONS = {
    'pending': {'verified', 'flagged', 'under_review', 'outdated', 'archived', 'removed'},
    'verified': {'flagged', 'under_review', 'outdated', 'archived', 'removed'},
    'flagged': {'verified', 'under_review', 'outdated', 'archived', 'removed'},
    'under_review': {'verified', 'flagged', 'outdated', 'archived', 'removed'},
    'outdated': {'verified', 'flagged', 'under_review', 'archived', 'removed'},
    'archived': {'under_review', 'verified', 'removed'},
    'removed': set(),
}
ACTIONS = {'verified': 'verify_report', 'flagged': 'flag_report', 'under_review': 'review_report',
           'outdated': 'mark_report_outdated', 'archived': 'archive_report', 'removed': 'remove_report'}


def now():
    return datetime.now(UTC).replace(tzinfo=None)


def utc(value):
    return value.replace(tzinfo=UTC) if value is not None else None


def is_admin(actor):
    return actor is not None and actor.role == 'admin'


def approved_categories(db):
    return list(db.scalars(select(HazardCategory).where(HazardCategory.slug.in_(APPROVED)).order_by(HazardCategory.hazard_category_id)))


def category(db, category_id):
    row = db.scalar(select(HazardCategory).where(HazardCategory.hazard_category_id == category_id, HazardCategory.slug.in_(APPROVED)))
    if row is None:
        raise HTTPException(404, 'Hazard category not found')
    return row


def category_view(row):
    return dict(hazard_category_id=row.hazard_category_id, slug=row.slug, category_name=row.category_name,
                marker_icon=row.marker_icon, created_at=utc(row.created_at), updated_at=utc(row.updated_at))


def potential_outdated(row, at=None):
    return row.status == 'outdated' or (row.status in STALE_CANDIDATES and row.last_updated_at < (at or now()) - timedelta(hours=settings.outdated_after_hours))


def reliability(confirm_count):
    # The existing frontend uses 2 and 5 for display only. No vote changes status.
    return 'high' if confirm_count >= 5 else 'medium' if confirm_count >= 2 else 'low'


def detail_options():
    return (joinedload(HazardReport.category), joinedload(HazardReport.reporter),
            selectinload(HazardReport.images), selectinload(HazardReport.updates).joinedload(ReportUpdate.author))


def base():
    return select(HazardReport).join(HazardReport.category).where(HazardCategory.slug.in_(APPROVED))


def get_report(db, report_id, actor=None, *, lock=False, detail=False, admin_only=False):
    stmt = base().where(HazardReport.report_id == report_id)
    if lock:
        stmt = select(HazardReport).where(HazardReport.report_id == report_id).with_for_update().execution_options(populate_existing=True)
    if detail:
        stmt = stmt.options(*detail_options())
    row = db.scalar(stmt)
    if row is None or row.category.slug not in APPROVED or (admin_only and not is_admin(actor)):
        raise HTTPException(404, 'Hazard report not found')
    if row.status not in PUBLIC_STATUSES and not is_admin(actor) and (actor is None or actor.user_id != row.user_id):
        raise HTTPException(404, 'Hazard report not found')
    return row


def permitted_edit(row, actor, *, allow_closed_admin=False):
    if row.user_id != actor.user_id and not is_admin(actor):
        raise HTTPException(403, 'You cannot modify another user’s report')
    if row.status in CLOSED_STATUSES and not (allow_closed_admin and is_admin(actor)):
        raise HTTPException(409, 'Closed reports cannot be modified')


def image_view(image):
    return dict(image_id=image.image_id, report_id=image.report_id,
                image_url=f'/api/hazards/{image.report_id}/images/{image.image_id}', mime_type=image.mime_type,
                byte_size=image.byte_size, created_at=utc(image.created_at), updated_at=utc(image.updated_at))


def update_view(update):
    return dict(update_id=update.update_id, report_id=update.report_id, user_id=update.user_id,
                user_name=update.author.full_name, update_note=update.update_note,
                created_at=utc(update.created_at), updated_at=utc(update.updated_at))


def verification_view(vote):
    return dict(verification_id=vote.verification_id, report_id=vote.report_id, user_id=vote.user_id,
                user_name=vote.voter.full_name, verification_type=vote.verification_type, comment=vote.comment,
                verified_at=utc(vote.created_at), created_at=utc(vote.created_at), updated_at=utc(vote.updated_at))


def counts_for(db, ids, actor=None):
    counts = {i: {'confirm_count': 0, 'flag_count': 0, 'user_vote': None} for i in ids}
    if not ids:
        return counts
    for report_id, kind, count in db.execute(select(Verification.report_id, Verification.verification_type, func.count())
                                             .where(Verification.report_id.in_(ids))
                                             .group_by(Verification.report_id, Verification.verification_type)):
        counts[report_id][f'{kind}_count'] = count
    if actor is not None:
        for report_id, kind in db.execute(select(Verification.report_id, Verification.verification_type)
                                         .where(Verification.report_id.in_(ids), Verification.user_id == actor.user_id)):
            counts[report_id]['user_vote'] = kind
    for c in counts.values():
        c['reliability_level'] = reliability(c['confirm_count'])
    return counts


def view(row, counts, distance=None):
    return dict(report_id=row.report_id, user_id=row.user_id, hazard_category_id=row.hazard_category_id,
                category_name=row.category.category_name, marker_icon=row.category.marker_icon, title=row.category.category_name,
                description=row.description, latitude=float(row.latitude), longitude=float(row.longitude),
                reported_at=utc(row.reported_at), last_updated_at=utc(row.last_updated_at), moderated_at=utc(row.moderated_at),
                status=row.status, created_at=utc(row.created_at), updated_at=utc(row.updated_at),
                reporter=dict(user_id=row.reporter.user_id, full_name=row.reporter.full_name, created_at=utc(row.reporter.created_at)),
                images=[image_view(i) for i in sorted(row.images, key=lambda i: i.image_id)],
                updates=[update_view(u) for u in sorted(row.updates, key=lambda u: (u.created_at, u.update_id), reverse=True)],
                distance_km=distance, is_potentially_outdated=potential_outdated(row), **counts)


def detail(db, report_id, actor=None, *, admin=False):
    row = get_report(db, report_id, actor, detail=True, admin_only=admin)
    result = view(row, counts_for(db, [report_id], actor)[report_id])
    if admin:
        result['verifications'] = vote_history(db, report_id)
    return result


def vote_history(db, report_id):
    return [verification_view(v) for v in db.scalars(select(Verification).options(joinedload(Verification.voter))
            .where(Verification.report_id == report_id).order_by(Verification.created_at, Verification.verification_id))]


def list_reports(db, f, actor=None, *, scope='public', outdated=False):
    stmt = base()
    if scope == 'public':
        stmt = stmt.where(HazardReport.status.in_(PUBLIC_STATUSES))
    elif scope == 'mine':
        if actor is None:
            raise HTTPException(401, 'Authentication required')
        stmt = stmt.where(HazardReport.user_id == actor.user_id)
    elif scope != 'admin' or not is_admin(actor):
        raise HTTPException(403, 'Administrator access required')
    if outdated:
        stmt = stmt.where(or_(HazardReport.status == 'outdated',
            HazardReport.status.in_(STALE_CANDIDATES) & (HazardReport.last_updated_at < now() - timedelta(hours=settings.outdated_after_hours))))
    if scope == 'admin':
        if getattr(f, 'date_from', None):
            stmt = stmt.where(HazardReport.reported_at >= f.date_from)
        if getattr(f, 'date_to', None):
            stmt = stmt.where(HazardReport.reported_at <= f.date_to)
    if f.hazard_category_id:
        stmt = stmt.where(HazardReport.hazard_category_id.in_(f.hazard_category_id))
    if f.status:
        stmt = stmt.where(HazardReport.status.in_(f.status))
    if f.has_flags is not None:
        has_flags = select(Verification.verification_id).where(Verification.report_id == HazardReport.report_id,
                     Verification.verification_type == 'flag').exists()
        stmt = stmt.where(has_flags if f.has_flags else ~has_flags)
    for word in (f.search or '').split():
        matches = [func.lower(HazardReport.description).contains(word.lower(), autoescape=True),
                   func.lower(HazardCategory.category_name).contains(word.lower(), autoescape=True)]
        if scope == 'admin':
            matches.append(HazardReport.reporter.has(func.lower(User.full_name).contains(word.lower(), autoescape=True)))
        number = word.removeprefix('#')
        if number.isascii() and number.isdigit() and len(number) <= 10 and int(number) <= 2147483647:
            matches.append(HazardReport.report_id == int(number))
        stmt = stmt.where(or_(*matches))
    offset = (f.page - 1) * f.page_size
    columns = {'reported_at': HazardReport.reported_at, 'last_updated_at': HazardReport.last_updated_at,
               'created_at': HazardReport.created_at}
    distances = {}
    if f.latitude is not None:
        if f.radius_km is not None:
            delta = degrees(f.radius_km / EARTH_RADIUS_KM) + 1e-9
            stmt = stmt.where(HazardReport.latitude.between(max(-90, f.latitude - delta), min(90, f.latitude + delta)))
        candidates = stmt.with_only_columns(HazardReport.report_id, HazardReport.latitude, HazardReport.longitude,
                       HazardReport.reported_at, HazardReport.last_updated_at, HazardReport.created_at)
        pairs = []
        for r in db.execute(candidates.execution_options(yield_per=500)):
            d = distance_km(f.latitude, f.longitude, float(r.latitude), float(r.longitude))
            if f.radius_km is None or d <= f.radius_km:
                pairs.append((r, d))
        pairs.sort(key=lambda p: p[0].report_id)
        pairs.sort(key=lambda p: p[1] if f.sort_by == 'distance' else getattr(p[0], f.sort_by), reverse=f.sort_order == 'desc')
        total = len(pairs)
        distances = {r.report_id: round(d, 6) for r, d in pairs[offset:offset + f.page_size]}
        ids = list(distances)
    else:
        total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery()))
        col = columns[f.sort_by]
        order = col.asc() if f.sort_order == 'asc' else col.desc()
        ids = list(db.scalars(stmt.with_only_columns(HazardReport.report_id).order_by(order, HazardReport.report_id).offset(offset).limit(f.page_size)))
    rows = {r.report_id: r for r in db.scalars(stmt.where(HazardReport.report_id.in_(ids)).options(*detail_options()))} if ids else {}
    counts = counts_for(db, ids, actor)
    return dict(items=[view(rows[i], counts[i], distances.get(i)) for i in ids if i in rows], total=total,
                page=f.page, page_size=f.page_size, total_pages=ceil(total / f.page_size))


def history(db, row, actor, note, *, refresh=True):
    stamp = now()
    update = ReportUpdate(report_id=row.report_id, user_id=actor.user_id, update_note=note, created_at=stamp, updated_at=stamp)
    db.add(update)
    row.updated_at = stamp
    if refresh:
        row.last_updated_at = stamp
    return update


def audit(db, row, actor, action, before, after):
    db.add(ActivityLog(admin_id=actor.user_id, action_type=action, target_type='hazard_report', target_id=row.report_id,
                      target_name=row.category.category_name, before_values=before, after_values=after))


def create(db, data, actor, prepared_image=None):
    from app.services import image_service
    category(db, data.hazard_category_id)
    stamp = now()
    row = HazardReport(**data.model_dump(), user_id=actor.user_id, status='pending', created_at=stamp,
                       updated_at=stamp, last_updated_at=stamp)
    db.add(row)
    path = None
    try:
        db.flush()
        if prepared_image is not None:
            _, path = image_service.store(db, row, prepared_image)
        db.commit()
    except Exception:
        db.rollback()
        if path is not None:
            image_service.cleanup(path)
        raise
    return detail(db, row.report_id, actor)


def edit(db, report_id, data, actor):
    row = get_report(db, report_id, actor, lock=True)
    permitted_edit(row, actor)
    if row.status != 'pending':
        raise HTTPException(409, 'Only pending reports may be edited; add a report update instead')
    # Preserve the meaning of previous votes. A voted report is corrected through its timeline.
    if db.scalar(select(Verification.verification_id).where(Verification.report_id == report_id).limit(1).with_for_update()) is not None:
        raise HTTPException(409, 'A report with votes cannot be edited; add a report update instead')
    values = data.model_dump(exclude_unset=True)
    if 'hazard_category_id' in values:
        category(db, values['hazard_category_id'])
    before = {k: getattr(row, k) for k in values}
    # Store the old and new field values in the existing timeline; do not overwrite history.
    changes = {k: {'before': str(before[k]), 'after': str(v)} for k, v in values.items() if before[k] != v}
    if changes:
        for key, value in values.items():
            setattr(row, key, value)
        history(db, row, actor, 'Report details edited: ' + json.dumps(changes, ensure_ascii=False))
        if is_admin(actor):
            audit(db, row, actor, 'edit_report', {k: v['before'] for k, v in changes.items()}, {k: v['after'] for k, v in changes.items()})
        db.commit()
    return detail(db, report_id, actor)


def moderate(db, report_id, target, actor, reason=None):
    if not is_admin(actor):
        raise HTTPException(403, 'Administrator access required')
    row = get_report(db, report_id, actor, lock=True, admin_only=True)
    target = STATUS_ALIASES.get(target, target)
    previous = row.status
    # "Keep report" in the existing outdated UI can refresh a stale verified report.
    keep = previous == target == 'verified' and potential_outdated(row)
    if not keep and target not in TRANSITIONS[previous]:
        raise HTTPException(409, 'Invalid hazard status transition')
    row.status = target
    row.moderated_at = now()
    note = f'Administrator status decision: {previous} → {target}.'
    # Reasons can contain private moderation information. Keep them in the admin audit record.
    history(db, row, actor, note)
    audit(db, row, actor, ACTIONS[target], {'status': previous}, {'status': target, 'reason': reason})
    db.commit()
    return detail(db, report_id, actor, admin=True)


def activity_history(db, report_id, actor):
    """Private per-report audit trail; no global dashboard/log feature is introduced."""
    if not is_admin(actor):
        raise HTTPException(403, 'Administrator access required')
    get_report(db, report_id, actor, admin_only=True)
    rows = db.scalars(select(ActivityLog).options(joinedload(ActivityLog.actor)).where(
        ActivityLog.target_type == 'hazard_report', ActivityLog.target_id == report_id)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.log_id.desc()))
    return [dict(log_id=r.log_id, admin_id=r.admin_id, admin_name=r.actor.full_name, action_type=r.action_type,
                 target_type=r.target_type, target_id=r.target_id, target_name=r.target_name,
                 before_values=r.before_values, after_values=r.after_values, created_at=utc(r.created_at),
                 updated_at=utc(r.updated_at), action_time=utc(r.created_at)) for r in rows]
