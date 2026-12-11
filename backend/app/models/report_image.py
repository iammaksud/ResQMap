"""Database mapping for report_images."""
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class ReportImage(Base):
    __tablename__ = "report_images"
    __table_args__ = (CheckConstraint("byte_size > 0"),)

    image_id = Column(Integer, primary_key=True)
    report_id = Column(Integer, ForeignKey("hazard_reports.report_id", ondelete="RESTRICT"), nullable=False, index=True)
    storage_key = Column(String(255), nullable=False, unique=True)
    mime_type = Column(String(64), nullable=False)
    byte_size = Column(Integer, nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    report = relationship("HazardReport", back_populates="images", passive_deletes=True)
