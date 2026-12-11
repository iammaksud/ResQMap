"""Database mapping for users."""
from sqlalchemy import Column, DateTime, Enum, Integer, String, func
from sqlalchemy.orm import relationship
from app.database.base import Base


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum('user', 'admin', name="user_role"), nullable=False, server_default="user")
    account_status = Column(Enum('active', 'suspended', name="account_status"), nullable=False, server_default="active")
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
    sessions = relationship("AuthSession", back_populates="user", passive_deletes=True)
    reports = relationship("HazardReport", back_populates="reporter", passive_deletes=True)
    updates = relationship("ReportUpdate", back_populates="author", passive_deletes=True)
    votes = relationship("Verification", back_populates="voter", passive_deletes=True)
    logs = relationship("ActivityLog", back_populates="actor", passive_deletes=True)
