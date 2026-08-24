from sqlalchemy import Column, Integer, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Storage(Base):
    """Общий склад."""
    __tablename__ = "storage"

    storage_id = Column(Integer, primary_key=True, index=True)
    material_id = Column(Integer, ForeignKey("material.material_id"), unique=True, nullable=False)
    quantity = Column(Float, default=0.0, nullable=False)
    min_quantity = Column(Float, default=0.0, nullable=False)

    material = relationship("Material", back_populates="storage_entry")


class EmployeeStorage(Base):
    """Личный склад монтажника."""
    __tablename__ = "employee_storage"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    material_id = Column(Integer, ForeignKey("material.material_id"), nullable=False)
    quantity = Column(Float, default=0.0, nullable=False)

    employee = relationship("Employee", back_populates="personal_storage")
    material = relationship("Material", back_populates="employee_stocks")
