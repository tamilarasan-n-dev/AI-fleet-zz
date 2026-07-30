from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, func, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)

    equipment_id = Column(Integer, ForeignKey("equipment.id"), nullable=True)
    rental_id = Column(Integer, ForeignKey("rentals.id"), nullable=True)

    alert_type = Column(String(50), nullable=False)
    # Types: overdue, due_soon, idle, no_operator, unauthorized_movement,
    # unexpected_usage, high_fuel, low_utilization, maintenance_due, anomaly

    severity = Column(String(20), nullable=False)  # critical, high, medium, info
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    recommendation = Column(Text, nullable=True)

    is_read = Column(Boolean, default=False)
    is_resolved = Column(Boolean, default=False)
    resolved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    escalation_level = Column(Integer, default=0)  # 0=operator, 1=site_mgr, 2=fleet_mgr, 3=regional_mgr

    confidence_score = Column(Float, nullable=True)
    metadata_json = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    equipment = relationship("Equipment", back_populates="alerts")
