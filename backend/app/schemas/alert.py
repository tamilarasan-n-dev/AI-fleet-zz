from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class AlertCreate(BaseModel):
    equipment_id: Optional[int] = None
    rental_id: Optional[int] = None
    alert_type: str
    severity: str
    title: str
    message: str
    recommendation: Optional[str] = None
    confidence_score: Optional[float] = None


class AlertResponse(BaseModel):
    id: int
    equipment_id: Optional[int] = None
    alert_type: str
    severity: str
    title: str
    message: str
    recommendation: Optional[str] = None
    is_read: bool
    is_resolved: bool
    escalation_level: int
    confidence_score: Optional[float] = None
    created_at: Optional[datetime] = None

    equipment_name: Optional[str] = None

    class Config:
        from_attributes = True


class AlertStats(BaseModel):
    total: int
    critical: int
    high: int
    medium: int
    info: int
    unresolved: int
