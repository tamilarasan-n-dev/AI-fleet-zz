from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.equipment import Equipment
from app.models.usage_log import UsageLog
from app.models.rental import Rental

router = APIRouter(prefix="/api/qr", tags=["QR Check-In/Out"])


class QRCheckIn(BaseModel):
    equipment_code: str
    operator_id: Optional[int] = None
    site_id: Optional[int] = None
    engine_hours: float = 0
    fuel_level: float = 0
    notes: Optional[str] = None


class QRCheckOut(BaseModel):
    equipment_code: str
    runtime_hours: float = 0
    engine_hours: float = 0
    fuel_consumed: float = 0
    idle_hours: float = 0
    notes: Optional[str] = None


@router.post("/scan")
def scan_qr(equipment_code: str, db: Session = Depends(get_db)):
    eq = db.query(Equipment).filter(Equipment.equipment_id == equipment_code).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    active_rental = (
        db.query(Rental)
        .filter(Rental.equipment_id == eq.id, Rental.status.in_(["active", "extended"]))
        .first()
    )

    return {
        "equipment": {
            "id": eq.id,
            "equipment_id": eq.equipment_id,
            "type": eq.equipment_type,
            "status": eq.status,
            "engine_hours": eq.engine_hours,
            "fuel_level": eq.current_fuel_level,
            "site_id": eq.current_site_id,
        },
        "has_active_rental": active_rental is not None,
        "rental_id": active_rental.id if active_rental else None,
        "can_check_in": eq.status == "available",
        "can_check_out": eq.status in ["rented", "overdue"],
    }


@router.post("/check-in")
def check_in(data: QRCheckIn, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    eq = db.query(Equipment).filter(Equipment.equipment_id == data.equipment_code).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    eq.status = "rented"
    eq.engine_hours = data.engine_hours
    eq.current_fuel_level = data.fuel_level
    if data.site_id:
        eq.current_site_id = data.site_id
    if data.operator_id:
        eq.current_operator_id = data.operator_id

    db.commit()
    return {"message": f"Equipment {eq.equipment_id} checked in successfully", "status": eq.status}


@router.post("/check-out")
def check_out(data: QRCheckOut, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    eq = db.query(Equipment).filter(Equipment.equipment_id == data.equipment_code).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    total_hours = data.runtime_hours + data.idle_hours
    utilization = (data.runtime_hours / total_hours * 100) if total_hours > 0 else 0

    log = UsageLog(
        equipment_id=eq.id,
        operator_id=eq.current_operator_id,
        site_id=eq.current_site_id,
        log_date=datetime.now(timezone.utc),
        runtime_hours=data.runtime_hours,
        engine_hours=data.engine_hours,
        idle_hours=data.idle_hours,
        fuel_consumed=data.fuel_consumed,
        fuel_efficiency=data.fuel_consumed / data.runtime_hours if data.runtime_hours > 0 else 0,
        utilization_percent=utilization,
        productivity_score=min(utilization * 1.1, 100),
    )
    db.add(log)

    eq.engine_hours = data.engine_hours
    eq.status = "available"
    eq.current_operator_id = None

    db.commit()
    return {"message": f"Equipment {eq.equipment_id} checked out successfully", "usage_logged": True}
