from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class OperatorCreate(BaseModel):
    operator_id: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    license_number: Optional[str] = None
    specialization: str = "Multi"
    experience_years: int = 0


class OperatorResponse(BaseModel):
    id: int
    operator_id: str
    full_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    specialization: str
    experience_years: int
    rating: float
    productivity_score: float
    total_hours_operated: float
    is_available: bool
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
