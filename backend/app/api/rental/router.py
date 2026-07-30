from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
import uuid

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.rental import Rental
from app.models.equipment import Equipment
from app.models.site import Site
from app.models.operator import Operator
from app.schemas.rental import RentalCreate, RentalReturn, RentalExtend, RentalResponse

router = APIRouter(prefix="/api/rentals", tags=["Rentals"])


def _enrich_rental(rental: Rental, db: Session) -> RentalResponse:
    resp = RentalResponse.model_validate(rental)
    eq = db.query(Equipment).filter(Equipment.id == rental.equipment_id).first()
    site = db.query(Site).filter(Site.id == rental.site_id).first()
    if eq:
        resp.equipment_name = f"{eq.equipment_id} - {eq.equipment_type}"
    if site:
        resp.site_name = site.name
    if rental.operator_id:
        op = db.query(Operator).filter(Operator.id == rental.operator_id).first()
        if op:
            resp.operator_name = op.full_name
    return resp


@router.get("/", response_model=List[RentalResponse])
def list_rentals(
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    query = db.query(Rental).filter(Rental.is_active == True)
    if status:
        query = query.filter(Rental.status == status)
    rentals = query.order_by(Rental.created_at.desc()).offset(skip).limit(limit).all()
    return [_enrich_rental(r, db) for r in rentals]


@router.get("/overdue", response_model=List[RentalResponse])
def get_overdue_rentals(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    rentals = (
        db.query(Rental)
        .filter(Rental.status == "active", Rental.expected_return_date < now)
        .all()
    )
    for r in rentals:
        r.status = "overdue"
        eq = db.query(Equipment).filter(Equipment.id == r.equipment_id).first()
        if eq:
            eq.status = "overdue"
    db.commit()
    return [_enrich_rental(r, db) for r in rentals]


@router.get("/upcoming-returns", response_model=List[RentalResponse])
def get_upcoming_returns(days: int = 7, db: Session = Depends(get_db)):
    from datetime import timedelta
    now = datetime.now(timezone.utc)
    deadline = now + timedelta(days=days)
    rentals = (
        db.query(Rental)
        .filter(
            Rental.status == "active",
            Rental.expected_return_date >= now,
            Rental.expected_return_date <= deadline,
        )
        .order_by(Rental.expected_return_date)
        .all()
    )
    return [_enrich_rental(r, db) for r in rentals]


@router.post("/", response_model=RentalResponse)
def create_rental(
    data: RentalCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    eq = db.query(Equipment).filter(Equipment.id == data.equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")
    if eq.status != "available":
        raise HTTPException(status_code=400, detail="Equipment not available for rental")

    rental_days = (data.expected_return_date - data.check_in_date).days
    if rental_days <= 0:
        raise HTTPException(status_code=400, detail="Return date must be after check-in date")

    rental = Rental(
        rental_id=f"RNT-{uuid.uuid4().hex[:8].upper()}",
        equipment_id=data.equipment_id,
        site_id=data.site_id,
        operator_id=data.operator_id,
        check_in_date=data.check_in_date,
        expected_return_date=data.expected_return_date,
        rental_days=rental_days,
        daily_rate=data.daily_rate,
        total_cost=rental_days * data.daily_rate,
        engine_hours_start=data.engine_hours_start,
        fuel_level_start=data.fuel_level_start,
        notes=data.notes,
    )
    db.add(rental)

    eq.status = "rented"
    eq.current_site_id = data.site_id
    if data.operator_id:
        eq.current_operator_id = data.operator_id

    db.commit()
    db.refresh(rental)
    return _enrich_rental(rental, db)


@router.post("/{rental_id}/return", response_model=RentalResponse)
def return_rental(
    rental_id: int,
    data: RentalReturn,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rental = db.query(Rental).filter(Rental.id == rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")

    now = datetime.now(timezone.utc)
    rental.actual_return_date = now
    rental.engine_hours_end = data.engine_hours_end
    rental.fuel_level_end = data.fuel_level_end
    rental.status = "returned"

    if now > rental.expected_return_date:
        overdue_days = (now - rental.expected_return_date).days
        rental.late_fee = overdue_days * rental.daily_rate * 1.5
        rental.total_cost += rental.late_fee

    eq = db.query(Equipment).filter(Equipment.id == rental.equipment_id).first()
    if eq:
        eq.status = "available"
        eq.engine_hours = data.engine_hours_end
        eq.current_operator_id = None

    db.commit()
    db.refresh(rental)
    return _enrich_rental(rental, db)


@router.post("/{rental_id}/extend", response_model=RentalResponse)
def extend_rental(
    rental_id: int,
    data: RentalExtend,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rental = db.query(Rental).filter(Rental.id == rental_id).first()
    if not rental:
        raise HTTPException(status_code=404, detail="Rental not found")

    old_days = rental.rental_days
    rental.expected_return_date = data.new_return_date
    rental.rental_days = (data.new_return_date - rental.check_in_date).days
    rental.total_cost = rental.rental_days * rental.daily_rate
    rental.extension_count += 1
    rental.status = "extended"

    db.commit()
    db.refresh(rental)
    return _enrich_rental(rental, db)
