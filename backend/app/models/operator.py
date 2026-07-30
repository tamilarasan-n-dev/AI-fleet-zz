from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Operator(Base):
    __tablename__ = "operators"

    id = Column(Integer, primary_key=True, index=True)
    operator_id = Column(String(20), unique=True, index=True, nullable=False)  # e.g. OP101
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True)
    phone = Column(String(50))
    license_number = Column(String(100))
    specialization = Column(String(100))  # Excavator, Crane, Bulldozer, Multi
    experience_years = Column(Integer, default=0)
    rating = Column(Float, default=5.0)
    productivity_score = Column(Float, default=0)
    total_hours_operated = Column(Float, default=0)
    is_available = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    assigned_equipment = relationship("Equipment", back_populates="current_operator", foreign_keys="Equipment.current_operator_id")
    rentals = relationship("Rental", back_populates="operator")
    usage_logs = relationship("UsageLog", back_populates="operator")
