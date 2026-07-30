from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from typing import Optional, List
import json
import io
import base64

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.equipment import Equipment
from app.models.site import Site
from app.models.operator import Operator
from app.models.rental import Rental
from app.models.usage_log import UsageLog
from app.schemas.equipment import EquipmentCreate, EquipmentUpdate, EquipmentResponse, EquipmentStats

router = APIRouter(prefix="/api/equipment", tags=["Equipment"])


@router.get("/", response_model=List[EquipmentResponse])
def list_equipment(
    status: Optional[str] = None,
    equipment_type: Optional[str] = None,
    site_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(Equipment).filter(Equipment.is_active == True)
    if status:
        query = query.filter(Equipment.status == status)
    if equipment_type:
        query = query.filter(Equipment.equipment_type == equipment_type)
    if site_id:
        query = query.filter(Equipment.current_site_id == site_id)

    items = query.offset(skip).limit(limit).all()
    result = []
    for eq in items:
        resp = EquipmentResponse.model_validate(eq)
        if eq.current_site:
            resp.site_name = eq.current_site.name
        if eq.current_operator:
            resp.operator_name = eq.current_operator.full_name
        result.append(resp)
    return result


@router.get("/stats", response_model=EquipmentStats)
def get_equipment_stats(db: Session = Depends(get_db)):
    total = db.query(Equipment).filter(Equipment.is_active == True).count()
    available = db.query(Equipment).filter(Equipment.status == "available", Equipment.is_active == True).count()
    rented = db.query(Equipment).filter(Equipment.status == "rented", Equipment.is_active == True).count()
    maintenance = db.query(Equipment).filter(Equipment.status == "maintenance", Equipment.is_active == True).count()
    overdue = db.query(Equipment).filter(Equipment.status == "overdue", Equipment.is_active == True).count()

    idle_equipment = (
        db.query(UsageLog.equipment_id)
        .filter(UsageLog.idle_hours > 8)
        .distinct()
        .count()
    )

    return EquipmentStats(
        total=total,
        available=available,
        rented=rented,
        maintenance=maintenance,
        overdue=overdue,
        idle=idle_equipment,
    )


@router.get("/{equipment_id}", response_model=EquipmentResponse)
def get_equipment(equipment_id: int, db: Session = Depends(get_db)):
    eq = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")
    resp = EquipmentResponse.model_validate(eq)
    if eq.current_site:
        resp.site_name = eq.current_site.name
    if eq.current_operator:
        resp.operator_name = eq.current_operator.full_name
    return resp


@router.post("/", response_model=EquipmentResponse)
def create_equipment(
    data: EquipmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if db.query(Equipment).filter(Equipment.equipment_id == data.equipment_id).first():
        raise HTTPException(status_code=400, detail="Equipment ID already exists")

    eq = Equipment(**data.model_dump())
    db.add(eq)
    db.commit()
    db.refresh(eq)
    return EquipmentResponse.model_validate(eq)


@router.put("/{equipment_id}", response_model=EquipmentResponse)
def update_equipment(
    equipment_id: int,
    data: EquipmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    eq = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(eq, key, value)

    db.commit()
    db.refresh(eq)
    return EquipmentResponse.model_validate(eq)


@router.get("/{equipment_id}/qr")
def generate_qr(equipment_id: int, db: Session = Depends(get_db)):
    eq = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    try:
        import qrcode
        qr_data = json.dumps({
            "equipment_id": eq.equipment_id,
            "type": eq.equipment_type,
            "serial": eq.serial_number,
        })
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(qr_data)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")

        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        img_str = base64.b64encode(buffer.getvalue()).decode()

        eq.qr_code = img_str
        db.commit()

        return {"qr_code": img_str, "equipment_id": eq.equipment_id}
    except ImportError:
        return {"qr_code": None, "message": "QR code library not installed"}
