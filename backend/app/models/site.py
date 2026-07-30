from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Site(Base):
    __tablename__ = "sites"

    id = Column(Integer, primary_key=True, index=True)
    site_id = Column(String(20), unique=True, index=True, nullable=False)  # e.g. S001
    name = Column(String(255), nullable=False)
    site_type = Column(String(50), nullable=False)  # construction, mining, storage_yard
    location = Column(String(255))
    city = Column(String(100))
    state = Column(String(100))
    gps_latitude = Column(Float, nullable=True)
    gps_longitude = Column(Float, nullable=True)
    manager_name = Column(String(255))
    contact_phone = Column(String(50))
    capacity = Column(Integer, default=50)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    equipment = relationship("Equipment", back_populates="current_site", foreign_keys="Equipment.current_site_id")
    rentals = relationship("Rental", back_populates="site")
