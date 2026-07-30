from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class UsageLog(Base):
    __tablename__ = "usage_logs"

    id = Column(Integer, primary_key=True, index=True)

    equipment_id = Column(Integer, ForeignKey("equipment.id"), nullable=False)
    operator_id = Column(Integer, ForeignKey("operators.id"), nullable=True)
    site_id = Column(Integer, ForeignKey("sites.id"), nullable=True)
    rental_id = Column(Integer, ForeignKey("rentals.id"), nullable=True)

    log_date = Column(DateTime(timezone=True), nullable=False)
    start_time = Column(DateTime(timezone=True), nullable=True)
    end_time = Column(DateTime(timezone=True), nullable=True)

    runtime_hours = Column(Float, default=0)
    engine_hours = Column(Float, default=0)
    operating_hours = Column(Float, default=0)
    idle_hours = Column(Float, default=0)

    fuel_consumed = Column(Float, default=0)  # liters
    fuel_efficiency = Column(Float, default=0)  # L/hr
    fuel_level_start = Column(Float, default=0)
    fuel_level_end = Column(Float, default=0)

    distance_traveled = Column(Float, default=0)  # km
    operating_cycles = Column(Integer, default=0)
    load_intensity = Column(Float, default=0)  # 0-100%

    gps_latitude = Column(Float, nullable=True)
    gps_longitude = Column(Float, nullable=True)

    downtime_hours = Column(Float, default=0)
    maintenance_downtime = Column(Float, default=0)

    utilization_percent = Column(Float, default=0)
    productivity_score = Column(Float, default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    equipment = relationship("Equipment", back_populates="usage_logs")
    operator = relationship("Operator", back_populates="usage_logs")
