"""Database mapping for activity_logs."""
from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, JSON, String, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class ActivityLog(Base):
    __tablename__ = "activity_logs"
    __table_args__ = (Index("ix_activity_target", "target_type", "target_id", "created_at"),)

    log_id = Column(Integer, primary_key=True)
    admin_id = Column(Integer, ForeignKey("users.user_id", ondelete="RESTRICT"), nullable=False, index=True)
    action_type = Column(String(64), nullable=False, index=True)
    target_type = Column(String(32), nullable=False)
    target_id = Column(Integer, nullable=False)
    target_name = Column(String(255), nullable=False)
    before_values = Column(JSON)
    after_values = Column(JSON)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    actor = relationship("User", back_populates="logs", passive_deletes=True)
