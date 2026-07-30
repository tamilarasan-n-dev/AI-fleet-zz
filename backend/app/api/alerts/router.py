from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.alert import Alert
from app.models.equipment import Equipment
from app.schemas.alert import AlertCreate, AlertResponse, AlertStats

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


@router.get("/", response_model=List[AlertResponse])
def list_alerts(
    severity: Optional[str] = None,
    alert_type: Optional[str] = None,
    unresolved_only: bool = False,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
):
    query = db.query(Alert)
    if severity:
        query = query.filter(Alert.severity == severity)
    if alert_type:
        query = query.filter(Alert.alert_type == alert_type)
    if unresolved_only:
        query = query.filter(Alert.is_resolved == False)

    alerts = query.order_by(Alert.created_at.desc()).offset(skip).limit(limit).all()
    result = []
    for a in alerts:
        resp = AlertResponse.model_validate(a)
        if a.equipment_id:
            eq = db.query(Equipment).filter(Equipment.id == a.equipment_id).first()
            if eq:
                resp.equipment_name = f"{eq.equipment_id} - {eq.equipment_type}"
        result.append(resp)
    return result


@router.get("/stats", response_model=AlertStats)
def get_alert_stats(db: Session = Depends(get_db)):
    total = db.query(Alert).count()
    critical = db.query(Alert).filter(Alert.severity == "critical", Alert.is_resolved == False).count()
    high = db.query(Alert).filter(Alert.severity == "high", Alert.is_resolved == False).count()
    medium = db.query(Alert).filter(Alert.severity == "medium", Alert.is_resolved == False).count()
    info = db.query(Alert).filter(Alert.severity == "info", Alert.is_resolved == False).count()
    unresolved = db.query(Alert).filter(Alert.is_resolved == False).count()

    return AlertStats(
        total=total, critical=critical, high=high,
        medium=medium, info=info, unresolved=unresolved,
    )


@router.post("/{alert_id}/resolve")
def resolve_alert(alert_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.is_resolved = True
    alert.resolved_by = current_user.id
    alert.resolved_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Alert resolved"}


@router.post("/{alert_id}/read")
def mark_alert_read(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_read = True
    db.commit()
    return {"message": "Alert marked as read"}
