from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from datetime import datetime, timedelta, timezone
import numpy as np

from app.core.database import get_db
from app.models.equipment import Equipment
from app.models.usage_log import UsageLog
from app.models.rental import Rental
from app.models.site import Site
from app.models.alert import Alert
from app.models.maintenance import MaintenanceRecord
from app.models.recommendation import Recommendation

router = APIRouter(prefix="/api/ml", tags=["Machine Learning"])


@router.get("/anomalies")
def detect_anomalies(db: Session = Depends(get_db)):
    """Detect anomalies using statistical thresholds (Isolation Forest-inspired)."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)

    equipment_list = db.query(Equipment).filter(Equipment.is_active == True).all()
    anomalies = []

    for eq in equipment_list:
        logs = (
            db.query(UsageLog)
            .filter(UsageLog.equipment_id == eq.id, UsageLog.log_date >= cutoff)
            .all()
        )
        if len(logs) < 3:
            continue

        runtimes = [l.runtime_hours for l in logs]
        idles = [l.idle_hours for l in logs]
        fuels = [l.fuel_consumed for l in logs]

        mean_runtime = np.mean(runtimes)
        std_runtime = np.std(runtimes) if len(runtimes) > 1 else 0
        mean_idle = np.mean(idles)
        std_idle = np.std(idles) if len(idles) > 1 else 0
        mean_fuel = np.mean(fuels)
        std_fuel = np.std(fuels) if len(fuels) > 1 else 0

        latest = logs[-1]

        anomaly_flags = []
        severity = "medium"

        if std_runtime > 0 and abs(latest.runtime_hours - mean_runtime) > 2 * std_runtime:
            direction = "above" if latest.runtime_hours > mean_runtime else "below"
            anomaly_flags.append({
                "type": "runtime_anomaly",
                "message": f"Runtime {latest.runtime_hours:.1f}h is significantly {direction} baseline ({mean_runtime:.1f}±{std_runtime:.1f}h)",
                "deviation": abs(latest.runtime_hours - mean_runtime) / std_runtime if std_runtime > 0 else 0,
            })
            severity = "high"

        if mean_idle > 0 and latest.idle_hours > mean_idle + 2 * std_idle and latest.idle_hours > 8:
            anomaly_flags.append({
                "type": "excessive_idle",
                "message": f"Idle hours {latest.idle_hours:.1f}h significantly above baseline ({mean_idle:.1f}h)",
                "idle_cost_estimate": round(latest.idle_hours * eq.hourly_rental_cost, 2),
            })
            severity = "critical" if latest.idle_hours > 12 else "high"

        if std_fuel > 0 and latest.fuel_consumed > mean_fuel + 2 * std_fuel:
            pct_above = ((latest.fuel_consumed - mean_fuel) / mean_fuel * 100) if mean_fuel > 0 else 0
            anomaly_flags.append({
                "type": "fuel_anomaly",
                "message": f"Fuel consumption {latest.fuel_consumed:.1f}L is {pct_above:.0f}% above baseline ({mean_fuel:.1f}L)",
            })
            severity = "high"

        if not eq.current_operator_id and eq.status == "rented":
            anomaly_flags.append({
                "type": "no_operator",
                "message": "Equipment is rented but has no assigned operator",
            })

        if anomaly_flags:
            anomalies.append({
                "equipment_id": eq.equipment_id,
                "equipment_type": eq.equipment_type,
                "severity": severity,
                "anomalies": anomaly_flags,
                "baseline": {
                    "mean_runtime": round(mean_runtime, 1),
                    "mean_idle": round(mean_idle, 1),
                    "mean_fuel": round(mean_fuel, 1),
                },
            })

    anomalies.sort(key=lambda x: {"critical": 0, "high": 1, "medium": 2, "low": 3}.get(x["severity"], 4))
    return {"anomalies": anomalies, "total": len(anomalies)}


@router.get("/demand-forecast")
def demand_forecast(days: int = 14, db: Session = Depends(get_db)):
    """Forecast equipment demand by site and type."""
    cutoff_90 = datetime.now(timezone.utc) - timedelta(days=90)

    historical = (
        db.query(
            Site.site_id,
            Site.name,
            Equipment.equipment_type,
            sql_func.count(Rental.id).label("rental_count"),
            sql_func.avg(Rental.rental_days).label("avg_duration"),
        )
        .join(Rental, Site.id == Rental.site_id)
        .join(Equipment, Equipment.id == Rental.equipment_id)
        .filter(Rental.check_in_date >= cutoff_90)
        .group_by(Site.site_id, Site.name, Equipment.equipment_type)
        .all()
    )

    forecasts = []
    for h in historical:
        weekly_rate = float(h.rental_count) / 13  # 90 days ≈ 13 weeks
        predicted_demand = round(weekly_rate * (days / 7), 1)

        current_at_site = (
            db.query(Equipment)
            .filter(
                Equipment.current_site_id == Site.id,
                Equipment.equipment_type == h.equipment_type,
                Equipment.status.in_(["available", "rented"]),
            )
            .join(Site, Site.site_id == h.site_id)
            .count()
        )

        gap = predicted_demand - current_at_site
        confidence = min(95, max(40, 60 + float(h.rental_count) * 2))

        demand_level = "high" if predicted_demand > 3 else "medium" if predicted_demand > 1 else "low"

        forecasts.append({
            "site_id": h.site_id,
            "site_name": h.name,
            "equipment_type": h.equipment_type,
            "predicted_demand": predicted_demand,
            "current_available": current_at_site,
            "gap": round(gap, 1),
            "demand_level": demand_level,
            "confidence": round(confidence, 1),
            "avg_rental_duration": round(float(h.avg_duration or 0), 1),
            "recommendation": f"Pre-position {abs(round(gap))} more {h.equipment_type}(s)" if gap > 0 else "Sufficient capacity",
        })

    forecasts.sort(key=lambda x: x["predicted_demand"], reverse=True)

    site_ids = list(set(f["site_id"] for f in forecasts))
    eq_types = list(set(f["equipment_type"] for f in forecasts))
    heatmap = {}
    for f in forecasts:
        if f["site_id"] not in heatmap:
            heatmap[f["site_id"]] = {"site_name": f["site_name"]}
        heatmap[f["site_id"]][f["equipment_type"]] = f["demand_level"]

    return {
        "forecast_days": days,
        "forecasts": forecasts,
        "heatmap": heatmap,
        "equipment_types": eq_types,
        "total_predicted_demand": sum(f["predicted_demand"] for f in forecasts),
    }


@router.get("/maintenance-risk")
def maintenance_risk(db: Session = Depends(get_db)):
    """Predict maintenance risk for equipment."""
    equipment_list = db.query(Equipment).filter(Equipment.is_active == True).all()
    risks = []

    for eq in equipment_list:
        hours_since_maintenance = eq.engine_hours
        if eq.last_maintenance_date:
            last_maint = (
                db.query(MaintenanceRecord)
                .filter(MaintenanceRecord.equipment_id == eq.id)
                .order_by(MaintenanceRecord.service_date.desc())
                .first()
            )
            if last_maint:
                hours_since_maintenance = eq.engine_hours - last_maint.engine_hours_at_service

        interval = eq.maintenance_interval_hours or 500
        risk_pct = min(100, (hours_since_maintenance / interval) * 100)

        cutoff_30 = datetime.now(timezone.utc) - timedelta(days=30)
        recent_logs = (
            db.query(UsageLog)
            .filter(UsageLog.equipment_id == eq.id, UsageLog.log_date >= cutoff_30)
            .all()
        )

        fuel_trend = "stable"
        if len(recent_logs) >= 5:
            recent_fuel = [l.fuel_efficiency for l in recent_logs[-5:] if l.fuel_efficiency > 0]
            if len(recent_fuel) >= 3:
                if recent_fuel[-1] > np.mean(recent_fuel[:-1]) * 1.15:
                    fuel_trend = "increasing"
                    risk_pct = min(100, risk_pct + 15)

        remaining_hours = max(0, interval - hours_since_maintenance)

        if risk_pct >= 80:
            severity = "critical"
        elif risk_pct >= 60:
            severity = "high"
        elif risk_pct >= 40:
            severity = "medium"
        else:
            severity = "low"

        risks.append({
            "equipment_id": eq.equipment_id,
            "equipment_type": eq.equipment_type,
            "risk_percent": round(risk_pct, 1),
            "severity": severity,
            "hours_since_service": round(hours_since_maintenance, 1),
            "maintenance_interval": interval,
            "remaining_hours": round(remaining_hours, 1),
            "fuel_trend": fuel_trend,
            "recommendation": (
                f"Schedule maintenance within {remaining_hours:.0f} operating hours"
                if risk_pct >= 60
                else "No immediate action needed"
            ),
        })

    risks.sort(key=lambda x: x["risk_percent"], reverse=True)
    return {"risks": risks, "high_risk_count": sum(1 for r in risks if r["risk_percent"] >= 60)}


@router.get("/recommendations")
def get_ai_recommendations(db: Session = Depends(get_db)):
    """AI Copilot: Generate actionable recommendations."""
    recommendations = []
    now = datetime.now(timezone.utc)

    overdue_rentals = (
        db.query(Rental)
        .filter(Rental.status.in_(["active", "extended"]), Rental.expected_return_date < now)
        .all()
    )
    for r in overdue_rentals:
        eq = db.query(Equipment).filter(Equipment.id == r.equipment_id).first()
        if not eq:
            continue
        overdue_days = (now - r.expected_return_date).days
        penalty = overdue_days * r.daily_rate * 1.5
        recommendations.append({
            "priority": "critical",
            "category": "return",
            "title": f"Return {eq.equipment_id}",
            "description": f"{eq.equipment_type} is {overdue_days} days overdue",
            "reason": f"Overdue by {overdue_days} days. Accumulating late fees.",
            "action": f"Immediately return {eq.equipment_id} to avoid further penalties",
            "estimated_penalty": round(penalty, 2),
            "confidence": 99,
        })

    cutoff_30 = now - timedelta(days=30)
    idle_equipment = (
        db.query(
            UsageLog.equipment_id,
            sql_func.avg(UsageLog.idle_hours).label("avg_idle"),
            sql_func.avg(UsageLog.utilization_percent).label("avg_util"),
        )
        .filter(UsageLog.log_date >= cutoff_30)
        .group_by(UsageLog.equipment_id)
        .having(sql_func.avg(UsageLog.utilization_percent) < 25)
        .all()
    )
    for ie in idle_equipment:
        eq = db.query(Equipment).filter(Equipment.id == ie.equipment_id).first()
        if not eq:
            continue
        wasted_cost = float(ie.avg_idle) * 30 * eq.hourly_rental_cost
        recommendations.append({
            "priority": "high",
            "category": "reduce_idle",
            "title": f"Reduce idle time for {eq.equipment_id}",
            "description": f"{eq.equipment_type} has only {float(ie.avg_util):.0f}% utilization",
            "reason": f"Average idle of {float(ie.avg_idle):.1f} hours/day. Estimated wasted rental cost: ${wasted_cost:,.0f}/month",
            "action": f"Reallocate {eq.equipment_id} to a higher-demand site or return",
            "estimated_savings": round(wasted_cost, 2),
            "confidence": 85,
        })

    equipment_needing_maintenance = (
        db.query(Equipment)
        .filter(
            Equipment.is_active == True,
            Equipment.engine_hours > Equipment.maintenance_interval_hours * 0.8,
        )
        .all()
    )
    for eq in equipment_needing_maintenance:
        remaining = eq.maintenance_interval_hours - eq.engine_hours
        if remaining < eq.maintenance_interval_hours * 0.2:
            recommendations.append({
                "priority": "medium",
                "category": "maintain",
                "title": f"Inspect {eq.equipment_id}",
                "description": f"{eq.equipment_type} approaching maintenance threshold",
                "reason": f"Only {remaining:.0f} engine hours until scheduled maintenance",
                "action": f"Schedule preventive maintenance for {eq.equipment_id}",
                "confidence": 78,
            })

    recommendations.sort(
        key=lambda x: {"critical": 0, "high": 1, "medium": 2, "low": 3}.get(x["priority"], 4)
    )

    return {
        "recommendations": recommendations[:15],
        "total": len(recommendations),
        "generated_at": now.isoformat(),
    }
