"""Database mapping for verifications."""
from sqlalchemy import Column, DateTime, Enum, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class Verification(Base):
    __tablename__ = "verifications"
    __table_args__ = (UniqueConstraint("report_id", "user_id", name="uq_verification_report_user"),)

    verification_id = Column(Integer, primary_key=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.report_id", ondelete="RESTRICT"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    verification_type = Column(Enum("confirm", "flag"), nullable=False)
    comment = Column(String(255))
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    report = relationship("HazardReport", back_populates="verifications", passive_deletes=True)
    voter = relationship("User", back_populates="votes", passive_deletes=True)
