from sqlalchemy import Column, Integer, String, Text, Float
from sqlalchemy.orm import relationship
from app.database import Base


class Material(Base):
    __tablename__ = "material"

    material_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    model = Column(String(255), nullable=True)
    unit = Column(String(50), nullable=False, default="шт")
    characteristics = Column(Text, nullable=True)
    price = Column(Float, default=0.0)   # цена за единицу, тенге

    storage_entry = relationship("Storage", back_populates="material", uselist=False)
    task_usages = relationship("TaskMaterial", back_populates="material")
    employee_stocks = relationship("EmployeeStorage", back_populates="material")
