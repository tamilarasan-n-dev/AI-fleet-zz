from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from datetime import datetime, timedelta, timezone

from app.core.database import get_db
from app.models.equipment import Equipment
from app.models.rental import Rental
from app.models.usage_log import UsageLog
from app.models.site import Site
from app.models.operator import Operator

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/dashboard-summary")
def dashboard_summary(db: Session = Depends(get_db)):
    total_eq = db.query(Equipment).filter(Equipment.is_active == True).count()
    available = db.query(Equipment).filter(Equipment.status == "available").count()
    rented = db.query(Equipment).filter(Equipment.status == "rented").count()
    maintenance = db.query(Equipment).filter(Equipment.status == "maintenance").count()
    overdue = db.query(Equipment).filter(Equipment.status == "overdue").count()

    now = datetime.now(timezone.utc)
    cutoff_30 = now - timedelta(days=30)

    total_runtime = (
        db.query(sql_func.coalesce(sql_func.sum(UsageLog.runtime_hours), 0))
        .filter(UsageLog.log_date >= cutoff_30)
        .scalar()
    )
    total_idle = (
        db.query(sql_func.coalesce(sql_func.sum(UsageLog.idle_hours), 0))
        .filter(UsageLog.log_date >= cutoff_30)
        .scalar()
    )
    total_fuel = (
        db.query(sql_func.coalesce(sql_func.sum(UsageLog.fuel_consumed), 0))
        .filter(UsageLog.log_date >= cutoff_30)
        .scalar()
    )
    avg_util = (
        db.query(sql_func.coalesce(sql_func.avg(UsageLog.utilization_percent), 0))
        .filter(UsageLog.log_date >= cutoff_30)
        .scalar()
    )

    active_rentals = db.query(Rental).filter(Rental.status.in_(["active", "extended"])).count()
    total_rental_revenue = (
        db.query(sql_func.coalesce(sql_func.sum(Rental.total_cost), 0))
        .filter(Rental.created_at >= cutoff_30)
        .scalar()
    )

    return {
        "fleet": {
            "total": total_eq,
            "available": available,
            "rented": rented,
            "maintenance": maintenance,
            "overdue": overdue,
        },
        "usage_30d": {
            "total_runtime_hours": round(float(total_runtime), 1),
            "total_idle_hours": round(float(total_idle), 1),
            "total_fuel_consumed": round(float(total_fuel), 1),
            "avg_utilization": round(float(avg_util), 1),
        },
        "rentals": {
            "active": active_rentals,
            "revenue_30d": round(float(total_rental_revenue), 2),
        },
    }


@router.get("/utilization-by-type")
def utilization_by_type(days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    results = (
        db.query(
            Equipment.equipment_type,
            sql_func.avg(UsageLog.utilization_percent).label("avg_util"),
            sql_func.sum(UsageLog.runtime_hours).label("total_runtime"),
            sql_func.sum(UsageLog.idle_hours).label("total_idle"),
            sql_func.count(sql_func.distinct(UsageLog.equipment_id)).label("equipment_count"),
        )
        .join(UsageLog, Equipment.id == UsageLog.equipment_id)
        .filter(UsageLog.log_date >= cutoff)
        .group_by(Equipment.equipment_type)
        .all()
    )

    return [
        {
            "type": r.equipment_type,
            "avg_utilization": round(float(r.avg_util or 0), 1),
            "total_runtime": round(float(r.total_runtime or 0), 1),
            "total_idle": round(float(r.total_idle or 0), 1),
            "equipment_count": r.equipment_count,
        }
        for r in results
    ]


@router.get("/utilization-by-site")
def utilization_by_site(days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    results = (
        db.query(
            Site.site_id,
            Site.name,
            sql_func.avg(UsageLog.utilization_percent).label("avg_util"),
            sql_func.count(sql_func.distinct(UsageLog.equipment_id)).label("eq_count"),
        )
        .join(UsageLog, Site.id == UsageLog.site_id)
        .filter(UsageLog.log_date >= cutoff)
        .group_by(Site.site_id, Site.name)
        .all()
    )

    return [
        {
            "site_id": r.site_id,
            "site_name": r.name,
            "avg_utilization": round(float(r.avg_util or 0), 1),
            "equipment_count": r.eq_count,
        }
        for r in results
    ]


@router.get("/fuel-analysis")
def fuel_analysis(days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    fleet_avg = (
        db.query(sql_func.coalesce(sql_func.avg(UsageLog.fuel_efficiency), 0))
        .filter(UsageLog.log_date >= cutoff, UsageLog.fuel_efficiency > 0)
        .scalar()
    )

    by_equipment = (
        db.query(
            Equipment.equipment_id,
            Equipment.equipment_type,
            sql_func.avg(UsageLog.fuel_efficiency).label("avg_eff"),
            sql_func.sum(UsageLog.fuel_consumed).label("total_fuel"),
        )
        .join(UsageLog, Equipment.id == UsageLog.equipment_id)
        .filter(UsageLog.log_date >= cutoff)
        .group_by(Equipment.equipment_id, Equipment.equipment_type)
        .order_by(sql_func.avg(UsageLog.fuel_efficiency).desc())
        .limit(20)
        .all()
    )

    return {
        "fleet_avg_fuel_efficiency": round(float(fleet_avg), 2),
        "equipment_fuel_data": [
            {
                "equipment_id": r.equipment_id,
                "type": r.equipment_type,
                "avg_fuel_efficiency": round(float(r.avg_eff or 0), 2),
                "total_fuel_consumed": round(float(r.total_fuel or 0), 1),
                "vs_fleet": "above" if float(r.avg_eff or 0) > float(fleet_avg) else "below",
            }
            for r in by_equipment
        ],
    }


@router.get("/rental-cost-analysis")
def rental_cost_analysis(db: Session = Depends(get_db)):
    results = (
        db.query(
            Equipment.equipment_id,
            Equipment.equipment_type,
            sql_func.sum(Rental.total_cost).label("total_cost"),
            sql_func.sum(Rental.rental_days).label("total_days"),
            sql_func.sum(Rental.late_fee).label("total_late_fees"),
        )
        .join(Rental, Equipment.id == Rental.equipment_id)
        .group_by(Equipment.equipment_id, Equipment.equipment_type)
        .all()
    )

    eq_runtime = {}
    for r in results:
        runtime = (
            db.query(sql_func.coalesce(sql_func.sum(UsageLog.runtime_hours), 1))
            .filter(UsageLog.equipment_id == Equipment.id)
            .scalar()
        )
        eq_runtime[r.equipment_id] = float(runtime)

    data = []
    for r in results:
        total_cost = float(r.total_cost or 0)
        runtime = eq_runtime.get(r.equipment_id, 1)
        cost_per_hour = total_cost / runtime if runtime > 0 else 0

        data.append({
            "equipment_id": r.equipment_id,
            "type": r.equipment_type,
            "total_rental_cost": round(total_cost, 2),
            "total_rental_days": int(r.total_days or 0),
            "total_late_fees": round(float(r.total_late_fees or 0), 2),
            "cost_per_operating_hour": round(cost_per_hour, 2),
        })

    return sorted(data, key=lambda x: x["total_rental_cost"], reverse=True)[:20]


@router.get("/daily-usage-trend")
def daily_usage_trend(days: int = 30, db: Session = Depends(get_db)):
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    results = (
        db.query(
            sql_func.date(UsageLog.log_date).label("date"),
            sql_func.sum(UsageLog.runtime_hours).label("runtime"),
            sql_func.sum(UsageLog.idle_hours).label("idle"),
            sql_func.sum(UsageLog.fuel_consumed).label("fuel"),
            sql_func.avg(UsageLog.utilization_percent).label("util"),
        )
        .filter(UsageLog.log_date >= cutoff)
        .group_by(sql_func.date(UsageLog.log_date))
        .order_by(sql_func.date(UsageLog.log_date))
        .all()
    )

    return [
        {
            "date": str(r.date),
            "runtime_hours": round(float(r.runtime or 0), 1),
            "idle_hours": round(float(r.idle or 0), 1),
            "fuel_consumed": round(float(r.fuel or 0), 1),
            "avg_utilization": round(float(r.util or 0), 1),
        }
        for r in results
    ]
