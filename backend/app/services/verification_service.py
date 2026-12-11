"""One immutable community vote per user/report; counts never decide status."""
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.models import Verification
from app.services import hazard_service as hazards


def counts(db, report_id, actor):
    hazards.get_report(db, report_id, actor)
    return hazards.counts_for(db, [report_id], actor)[report_id]


def submit(db, report_id, kind, comment, actor):
    row = hazards.get_report(db, report_id, actor, lock=True)
    if row.status in hazards.CLOSED_STATUSES:
        raise HTTPException(409, 'Closed reports cannot receive votes')
    if row.user_id == actor.user_id:
        raise HTTPException(403, 'You cannot verify your own report')
    existing = db.scalar(select(Verification).where(Verification.report_id == report_id,
                         Verification.user_id == actor.user_id).with_for_update())
    if existing is not None:
        raise HTTPException(409, 'You have already voted on this report')
    vote = Verification(report_id=report_id, user_id=actor.user_id, verification_type=kind, comment=comment or None)
    db.add(vote)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # The unique constraint also protects concurrent requests. Other integrity
        # errors remain generic database failures rather than mislabeled duplicate votes.
        if db.scalar(select(Verification.verification_id).where(Verification.report_id == report_id,
                     Verification.user_id == actor.user_id)) is not None:
            raise HTTPException(409, 'You have already voted on this report') from None
        raise
    return {**hazards.counts_for(db, [report_id], actor)[report_id], 'verification': hazards.verification_view(vote)}
