from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, func, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base


class Rental(Base):
    __tablename__ = "rentals"

    id = Column(Integer, primary_key=True, index=True)
    rental_id = Column(String(50), unique=True, index=True, nullable=False)

    equipment_id = Column(Integer, ForeignKey("equipment.id"), nullable=False)
    site_id = Column(Integer, ForeignKey("sites.id"), nullable=False)
    operator_id = Column(Integer, ForeignKey("operators.id"), nullable=True)

    check_in_date = Column(DateTime(timezone=True), nullable=False)
    expected_return_date = Column(DateTime(timezone=True), nullable=False)
    actual_return_date = Column(DateTime(timezone=True), nullable=True)

    status = Column(String(30), nullable=False, default="active")  # active, returned, overdue, extended
    rental_days = Column(Integer, nullable=False)
    daily_rate = Column(Float, nullable=False)
    total_cost = Column(Float, default=0)
    extension_count = Column(Integer, default=0)
    late_fee = Column(Float, default=0)

    engine_hours_start = Column(Float, default=0)
    engine_hours_end = Column(Float, nullable=True)
    fuel_level_start = Column(Float, default=0)
    fuel_level_end = Column(Float, nullable=True)

    notes = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    equipment = relationship("Equipment", back_populates="rentals")
    site = relationship("Site", back_populates="rentals")
    operator = relationship("Operator", back_populates="rentals")
