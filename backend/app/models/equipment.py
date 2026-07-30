from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, func, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class Equipment(Base):
    __tablename__ = "equipment"

    id = Column(Integer, primary_key=True, index=True)
    equipment_id = Column(String(20), unique=True, index=True, nullable=False)  # e.g. EQX1001
    equipment_type = Column(String(50), nullable=False)  # Excavator, Crane, Bulldozer, Grader
    serial_number = Column(String(100), unique=True, nullable=False)
    manufacturer = Column(String(100), nullable=False)
    model = Column(String(100))
    year = Column(Integer)

    status = Column(String(30), nullable=False, default="available")  # available, rented, maintenance, overdue, retired
    condition = Column(String(30), default="good")  # excellent, good, fair, poor

    current_site_id = Column(Integer, ForeignKey("sites.id"), nullable=True)
    current_operator_id = Column(Integer, ForeignKey("operators.id"), nullable=True)

    engine_hours = Column(Float, default=0)
    fuel_capacity = Column(Float, default=0)
    current_fuel_level = Column(Float, default=0)
    daily_rental_cost = Column(Float, default=0)
    hourly_rental_cost = Column(Float, default=0)

    last_maintenance_date = Column(DateTime(timezone=True), nullable=True)
    next_maintenance_due = Column(DateTime(timezone=True), nullable=True)
    maintenance_interval_hours = Column(Float, default=500)

    qr_code = Column(Text, nullable=True)
    gps_latitude = Column(Float, nullable=True)
    gps_longitude = Column(Float, nullable=True)

    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    current_site = relationship("Site", back_populates="equipment", foreign_keys=[current_site_id])
    current_operator = relationship("Operator", back_populates="assigned_equipment", foreign_keys=[current_operator_id])
    rentals = relationship("Rental", back_populates="equipment")
    usage_logs = relationship("UsageLog", back_populates="equipment")
    maintenance_records = relationship("MaintenanceRecord", back_populates="equipment")
    alerts = relationship("Alert", back_populates="equipment")
