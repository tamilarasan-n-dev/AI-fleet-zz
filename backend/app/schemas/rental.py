from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class RentalCreate(BaseModel):
    equipment_id: int
    site_id: int
    operator_id: Optional[int] = None
    check_in_date: datetime
    expected_return_date: datetime
    daily_rate: float
    engine_hours_start: float = 0
    fuel_level_start: float = 0
    notes: Optional[str] = None


class RentalReturn(BaseModel):
    engine_hours_end: float
    fuel_level_end: float
    notes: Optional[str] = None


class RentalExtend(BaseModel):
    new_return_date: datetime
    reason: Optional[str] = None


class RentalResponse(BaseModel):
    id: int
    rental_id: str
    equipment_id: int
    site_id: int
    operator_id: Optional[int] = None
    check_in_date: datetime
    expected_return_date: datetime
    actual_return_date: Optional[datetime] = None
    status: str
    rental_days: int
    daily_rate: float
    total_cost: float
    extension_count: int
    late_fee: float
    engine_hours_start: float
    engine_hours_end: Optional[float] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None

    equipment_name: Optional[str] = None
    site_name: Optional[str] = None
    operator_name: Optional[str] = None

    class Config:
        from_attributes = True
