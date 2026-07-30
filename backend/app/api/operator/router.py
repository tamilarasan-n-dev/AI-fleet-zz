from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.operator import Operator
from app.schemas.operator import OperatorCreate, OperatorResponse

router = APIRouter(prefix="/api/operators", tags=["Operators"])


@router.get("/", response_model=List[OperatorResponse])
def list_operators(db: Session = Depends(get_db)):
    operators = db.query(Operator).filter(Operator.is_active == True).all()
    return [OperatorResponse.model_validate(op) for op in operators]


@router.get("/{operator_id}", response_model=OperatorResponse)
def get_operator(operator_id: int, db: Session = Depends(get_db)):
    op = db.query(Operator).filter(Operator.id == operator_id).first()
    if not op:
        raise HTTPException(status_code=404, detail="Operator not found")
    return OperatorResponse.model_validate(op)


@router.post("/", response_model=OperatorResponse)
def create_operator(data: OperatorCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if db.query(Operator).filter(Operator.operator_id == data.operator_id).first():
        raise HTTPException(status_code=400, detail="Operator ID already exists")
    op = Operator(**data.model_dump())
    db.add(op)
    db.commit()
    db.refresh(op)
    return OperatorResponse.model_validate(op)
