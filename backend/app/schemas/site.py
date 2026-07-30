from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SiteCreate(BaseModel):
    site_id: str
    name: str
    site_type: str
    location: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    gps_latitude: Optional[float] = None
    gps_longitude: Optional[float] = None
    manager_name: Optional[str] = None
    contact_phone: Optional[str] = None
    capacity: int = 50


class SiteResponse(BaseModel):
    id: int
    site_id: str
    name: str
    site_type: str
    location: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    manager_name: Optional[str] = None
    capacity: int
    equipment_count: Optional[int] = 0
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
