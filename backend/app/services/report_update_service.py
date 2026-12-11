"""Append-only hazard timeline."""
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.models import ReportUpdate
from app.services import hazard_service as hazards


def list_updates(db, report_id, actor):
    hazards.get_report(db, report_id, actor)
    return [hazards.update_view(u) for u in db.scalars(select(ReportUpdate).options(joinedload(ReportUpdate.author))
            .where(ReportUpdate.report_id == report_id).order_by(ReportUpdate.created_at.desc(), ReportUpdate.update_id.desc()))]


def add(db, report_id, data, actor):
    row = hazards.get_report(db, report_id, actor, lock=True)
    hazards.permitted_edit(row, actor)
    update = hazards.history(db, row, actor, data.update_note)
    db.flush()
    if hazards.is_admin(actor):
        hazards.audit(db, row, actor, 'add_report_update', None, {'update_id': update.update_id})
    db.commit()
    return hazards.update_view(update)
