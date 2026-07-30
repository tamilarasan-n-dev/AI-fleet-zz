from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.site import Site
from app.models.equipment import Equipment
from app.schemas.site import SiteCreate, SiteResponse

router = APIRouter(prefix="/api/sites", tags=["Sites"])


@router.get("/", response_model=List[SiteResponse])
def list_sites(db: Session = Depends(get_db)):
    sites = db.query(Site).filter(Site.is_active == True).all()
    result = []
    for s in sites:
        resp = SiteResponse.model_validate(s)
        resp.equipment_count = db.query(Equipment).filter(Equipment.current_site_id == s.id).count()
        result.append(resp)
    return result


@router.get("/{site_id}", response_model=SiteResponse)
def get_site(site_id: int, db: Session = Depends(get_db)):
    s = db.query(Site).filter(Site.id == site_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Site not found")
    resp = SiteResponse.model_validate(s)
    resp.equipment_count = db.query(Equipment).filter(Equipment.current_site_id == s.id).count()
    return resp


@router.post("/", response_model=SiteResponse)
def create_site(data: SiteCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(Site).filter(Site.site_id == data.site_id).first():
        raise HTTPException(status_code=400, detail="Site ID already exists")
    site = Site(**data.model_dump())
    db.add(site)
    db.commit()
    db.refresh(site)
    return SiteResponse.model_validate(site)
