from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.database import engine, Base
from app.api.auth.router import router as auth_router
from app.api.equipment.router import router as equipment_router
from app.api.site.router import router as site_router
from app.api.operator.router import router as operator_router
from app.api.rental.router import router as rental_router
from app.api.usage.router import router as usage_router
from app.api.alerts.router import router as alerts_router
from app.api.analytics.router import router as analytics_router
from app.api.ml.router import router as ml_router
from app.api.qr.router import router as qr_router

settings = get_settings()

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="AI-powered fleet intelligence platform for smart equipment rental tracking",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(equipment_router)
app.include_router(site_router)
app.include_router(operator_router)
app.include_router(rental_router)
app.include_router(usage_router)
app.include_router(alerts_router)
app.include_router(analytics_router)
app.include_router(ml_router)
app.include_router(qr_router)


@app.get("/")
def root():
    return {
        "name": settings.app_name,
        "version": settings.version,
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
