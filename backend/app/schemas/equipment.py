from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class EquipmentCreate(BaseModel):
    equipment_id: str
    equipment_type: str
    serial_number: str
    manufacturer: str
    model: Optional[str] = None
    year: Optional[int] = None
    status: str = "available"
    condition: str = "good"
    current_site_id: Optional[int] = None
    engine_hours: float = 0
    fuel_capacity: float = 0
    current_fuel_level: float = 0
    daily_rental_cost: float = 0
    hourly_rental_cost: float = 0
    maintenance_interval_hours: float = 500
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None


class EquipmentUpdate(BaseModel):
    status: Optional[str] = None
    condition: Optional[str] = None
    current_site_id: Optional[int] = None
    current_operator_id: Optional[int] = None
    engine_hours: Optional[float] = None
    current_fuel_level: Optional[float] = None
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None


class EquipmentResponse(BaseModel):
    id: int
    equipment_id: str
    equipment_type: str
    serial_number: str
    manufacturer: str
    model: Optional[str] = None
    year: Optional[int] = None
    status: str
    condition: str
    current_site_id: Optional[int] = None
    current_operator_id: Optional[int] = None
    engine_hours: float
    fuel_capacity: float
    current_fuel_level: float
    daily_rental_cost: float
    hourly_rental_cost: float
    last_maintenance_date: Optional[datetime] = None
    next_maintenance_due: Optional[datetime] = None
    qr_code: Optional[str] = None
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    is_active: bool
    created_at: Optional[datetime] = None

    site_name: Optional[str] = None
    operator_name: Optional[str] = None

    class Config:
        from_attributes = True


class EquipmentStats(BaseModel):
    total: int
    available: int
    rented: int
    maintenance: int
    overdue: int
    idle: int
