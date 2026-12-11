"""Database mapping for resource_categories."""
from sqlalchemy import Column, DateTime, Integer, String, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class ResourceCategory(Base):
    __tablename__ = "resource_categories"

    category_id = Column(Integer, primary_key=True)
    slug = Column(String(64), nullable=False, unique=True)
    category_name = Column(String(100), nullable=False)
    marker_icon = Column(String(64), nullable=False)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    resources = relationship("EmergencyResource", back_populates="category", passive_deletes=True)
