"""Database mapping for emergency_resources."""
from sqlalchemy import Boolean, true, CheckConstraint, Column, DateTime, Enum, ForeignKey, Index, Integer, Numeric, String, Text, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class EmergencyResource(Base):
    __tablename__ = "emergency_resources"
    __table_args__ = (CheckConstraint("latitude BETWEEN -90 AND 90"), CheckConstraint("longitude BETWEEN -180 AND 180"), Index("ix_resources_visibility", "deleted_at", "status", "category_id"),)

    resource_id = Column(Integer, primary_key=True)
    category_id = Column(Integer, ForeignKey("resource_categories.category_id", ondelete="RESTRICT"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    address = Column(String(255), nullable=False)
    latitude = Column(Numeric(9,6), nullable=False)
    longitude = Column(Numeric(9,6), nullable=False)
    contact_info = Column(String(150))
    description = Column(Text)
    status = Column(Enum('available', 'unavailable', name="resource_status"), nullable=False, server_default="available")
    is_active = Column(Boolean, nullable=False, server_default=true())
    created_by = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    updated_by = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    deleted_at = Column(DateTime)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    category = relationship("ResourceCategory", back_populates="resources", passive_deletes=True)
