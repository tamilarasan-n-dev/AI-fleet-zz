from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class UsageLogCreate(BaseModel):
    equipment_id: int
    operator_id: Optional[int] = None
    site_id: Optional[int] = None
    rental_id: Optional[int] = None
    log_date: datetime
    runtime_hours: float = 0
    engine_hours: float = 0
    operating_hours: float = 0
    idle_hours: float = 0
    fuel_consumed: float = 0
    fuel_efficiency: float = 0
    distance_traveled: float = 0
    operating_cycles: int = 0
    load_intensity: float = 0
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    downtime_hours: float = 0
    maintenance_downtime: float = 0


class UsageLogResponse(BaseModel):
    id: int
    equipment_id: int
    operator_id: Optional[int] = None
    log_date: datetime
    runtime_hours: float
    engine_hours: float
    idle_hours: float
    fuel_consumed: float
    fuel_efficiency: float
    utilization_percent: float
    productivity_score: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UsageSummary(BaseModel):
    total_runtime_hours: float
    total_idle_hours: float
    total_fuel_consumed: float
    avg_utilization: float
    avg_fuel_efficiency: float
    total_downtime: float
    total_operating_cycles: int
    avg_productivity: float
