"""Database mapping for hazard_reports."""
from sqlalchemy import CheckConstraint, Column, DateTime, Enum, ForeignKey, Index, Integer, Numeric, Text, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class HazardReport(Base):
    __tablename__ = "hazard_reports"
    __table_args__ = (CheckConstraint("latitude BETWEEN -90 AND 90"), CheckConstraint("longitude BETWEEN -180 AND 180"), Index("ix_reports_owner_date", "user_id", "reported_at"), Index("ix_reports_stale", "status", "last_updated_at"), Index("ix_reports_category_date", "status", "hazard_category_id", "reported_at"),)

    report_id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    hazard_category_id = Column(Integer, ForeignKey("hazard_categories.hazard_category_id", ondelete="RESTRICT"), nullable=False, index=True)
    description = Column(Text, nullable=False)
    latitude = Column(Numeric(9,6), nullable=False)
    longitude = Column(Numeric(9,6), nullable=False)
    reported_at = Column(DateTime, nullable=False)
    last_updated_at = Column(DateTime, nullable=False, server_default=func.now())
    moderated_at = Column(DateTime)
    status = Column(Enum('pending', 'verified', 'flagged', 'under_review', 'outdated', 'archived', 'removed', name="hazard_status"), nullable=False, server_default="pending")
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    reporter = relationship("User", back_populates="reports", passive_deletes=True)
    category = relationship("HazardCategory", back_populates="reports", passive_deletes=True)
    images = relationship("ReportImage", back_populates="report", passive_deletes=True)
    updates = relationship("ReportUpdate", back_populates="report", passive_deletes=True)
    verifications = relationship("Verification", back_populates="report", passive_deletes=True)
