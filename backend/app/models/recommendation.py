from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, func, Text
from app.core.database import Base


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)

    equipment_id = Column(Integer, ForeignKey("equipment.id"), nullable=True)

    category = Column(String(50), nullable=False)
    # Categories: return, relocate, inspect, maintain, assign_operator, extend, reduce_idle

    priority = Column(String(20), nullable=False)  # critical, high, medium, low
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    action = Column(Text, nullable=False)

    confidence_score = Column(Float, default=0)
    estimated_savings = Column(Float, nullable=True)
    estimated_penalty = Column(Float, nullable=True)

    is_applied = Column(Boolean, default=False)
    applied_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    applied_at = Column(DateTime(timezone=True), nullable=True)

    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
