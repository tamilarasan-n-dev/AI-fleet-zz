from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from typing import List, Optional
from datetime import datetime, timedelta, timezone

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.usage_log import UsageLog
from app.models.equipment import Equipment
from app.schemas.usage import UsageLogCreate, UsageLogResponse, UsageSummary

router = APIRouter(prefix="/api/usage", tags=["Usage Logging"])


@router.get("/", response_model=List[UsageLogResponse])
def list_usage_logs(
    equipment_id: Optional[int] = None,
    days: int = 30,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    query = db.query(UsageLog).filter(UsageLog.log_date >= cutoff)
    if equipment_id:
        query = query.filter(UsageLog.equipment_id == equipment_id)
    logs = query.order_by(UsageLog.log_date.desc()).offset(skip).limit(limit).all()
    return [UsageLogResponse.model_validate(log) for log in logs]


@router.get("/summary", response_model=UsageSummary)
def get_usage_summary(
    equipment_id: Optional[int] = None,
    days: int = 30,
    db: Session = Depends(get_db),
):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    query = db.query(UsageLog).filter(UsageLog.log_date >= cutoff)
    if equipment_id:
        query = query.filter(UsageLog.equipment_id == equipment_id)

    result = db.query(
        sql_func.coalesce(sql_func.sum(UsageLog.runtime_hours), 0),
        sql_func.coalesce(sql_func.sum(UsageLog.idle_hours), 0),
        sql_func.coalesce(sql_func.sum(UsageLog.fuel_consumed), 0),
        sql_func.coalesce(sql_func.avg(UsageLog.utilization_percent), 0),
        sql_func.coalesce(sql_func.avg(UsageLog.fuel_efficiency), 0),
        sql_func.coalesce(sql_func.sum(UsageLog.downtime_hours), 0),
        sql_func.coalesce(sql_func.sum(UsageLog.operating_cycles), 0),
        sql_func.coalesce(sql_func.avg(UsageLog.productivity_score), 0),
    ).filter(UsageLog.log_date >= cutoff)

    if equipment_id:
        result = result.filter(UsageLog.equipment_id == equipment_id)

    row = result.first()
    return UsageSummary(
        total_runtime_hours=float(row[0]),
        total_idle_hours=float(row[1]),
        total_fuel_consumed=float(row[2]),
        avg_utilization=float(row[3]),
        avg_fuel_efficiency=float(row[4]),
        total_downtime=float(row[5]),
        total_operating_cycles=int(row[6]),
        avg_productivity=float(row[7]),
    )


@router.get("/equipment/{equipment_id}/utilization")
def get_equipment_utilization(equipment_id: int, days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    logs = (
        db.query(UsageLog)
        .filter(UsageLog.equipment_id == equipment_id, UsageLog.log_date >= cutoff)
        .order_by(UsageLog.log_date)
        .all()
    )

    eq = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")

    total_runtime = sum(l.runtime_hours for l in logs)
    total_idle = sum(l.idle_hours for l in logs)
    total_available = (total_runtime + total_idle) if (total_runtime + total_idle) > 0 else 1
    utilization = (total_runtime / total_available) * 100

    total_fuel = sum(l.fuel_consumed for l in logs)
    avg_fuel_eff = total_fuel / total_runtime if total_runtime > 0 else 0

    daily_data = []
    for log in logs:
        daily_data.append({
            "date": log.log_date.isoformat() if log.log_date else None,
            "runtime": log.runtime_hours,
            "idle": log.idle_hours,
            "fuel": log.fuel_consumed,
            "utilization": log.utilization_percent,
        })

    return {
        "equipment_id": eq.equipment_id,
        "equipment_type": eq.equipment_type,
        "total_runtime_hours": round(total_runtime, 1),
        "total_idle_hours": round(total_idle, 1),
        "total_available_hours": round(total_available, 1),
        "utilization_percent": round(utilization, 1),
        "total_fuel_consumed": round(total_fuel, 1),
        "avg_fuel_efficiency": round(avg_fuel_eff, 2),
        "daily_data": daily_data,
    }


@router.post("/", response_model=UsageLogResponse)
def create_usage_log(
    data: UsageLogCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    total_hours = data.runtime_hours + data.idle_hours
    utilization = (data.runtime_hours / total_hours * 100) if total_hours > 0 else 0
    fuel_eff = data.fuel_consumed / data.runtime_hours if data.runtime_hours > 0 else 0

    log = UsageLog(
        **data.model_dump(),
        utilization_percent=utilization,
        productivity_score=min(utilization * 1.1, 100),
        fuel_efficiency=fuel_eff,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return UsageLogResponse.model_validate(log)


@router.get("/top-utilized")
def get_top_utilized(limit: int = 10, days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    results = (
        db.query(
            UsageLog.equipment_id,
            sql_func.avg(UsageLog.utilization_percent).label("avg_util"),
            sql_func.sum(UsageLog.runtime_hours).label("total_runtime"),
        )
        .filter(UsageLog.log_date >= cutoff)
        .group_by(UsageLog.equipment_id)
        .order_by(sql_func.avg(UsageLog.utilization_percent).desc())
        .limit(limit)
        .all()
    )

    data = []
    for r in results:
        eq = db.query(Equipment).filter(Equipment.id == r.equipment_id).first()
        if eq:
            data.append({
                "equipment_id": eq.equipment_id,
                "equipment_type": eq.equipment_type,
                "avg_utilization": round(float(r.avg_util), 1),
                "total_runtime": round(float(r.total_runtime), 1),
            })
    return data


@router.get("/least-utilized")
def get_least_utilized(limit: int = 10, days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    results = (
        db.query(
            UsageLog.equipment_id,
            sql_func.avg(UsageLog.utilization_percent).label("avg_util"),
            sql_func.sum(UsageLog.idle_hours).label("total_idle"),
        )
        .filter(UsageLog.log_date >= cutoff)
        .group_by(UsageLog.equipment_id)
        .order_by(sql_func.avg(UsageLog.utilization_percent))
        .limit(limit)
        .all()
    )

    data = []
    for r in results:
        eq = db.query(Equipment).filter(Equipment.id == r.equipment_id).first()
        if eq:
            data.append({
                "equipment_id": eq.equipment_id,
                "equipment_type": eq.equipment_type,
                "avg_utilization": round(float(r.avg_util), 1),
                "total_idle": round(float(r.total_idle), 1),
                "recommendation": f"Reallocate {eq.equipment_id}" if float(r.avg_util) < 25 else "Monitor usage",
            })
    return data
