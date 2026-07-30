from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, func, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class MaintenanceRecord(Base):
    __tablename__ = "maintenance_records"

    id = Column(Integer, primary_key=True, index=True)

    equipment_id = Column(Integer, ForeignKey("equipment.id"), nullable=False)

    maintenance_type = Column(String(50), nullable=False)  # preventive, corrective, emergency
    description = Column(Text, nullable=True)
    parts_replaced = Column(Text, nullable=True)

    cost = Column(Float, default=0)
    downtime_hours = Column(Float, default=0)

    engine_hours_at_service = Column(Float, default=0)
    next_service_engine_hours = Column(Float, nullable=True)

    service_date = Column(DateTime(timezone=True), nullable=False)
    completed_date = Column(DateTime(timezone=True), nullable=True)

    status = Column(String(30), default="completed")  # scheduled, in_progress, completed
    technician = Column(String(255), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    equipment = relationship("Equipment", back_populates="maintenance_records")
