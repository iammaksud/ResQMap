"""Database mapping for report_updates."""
from sqlalchemy import Column, DateTime, ForeignKey, Integer, Text, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class ReportUpdate(Base):
    __tablename__ = "report_updates"

    update_id = Column(Integer, primary_key=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.report_id", ondelete="RESTRICT"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    update_note = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    report = relationship("HazardReport", back_populates="updates", passive_deletes=True)
    author = relationship("User", back_populates="updates", passive_deletes=True)
