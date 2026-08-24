import enum
from sqlalchemy import Column, Integer, Float, Text, String, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class RequestStatus(str, enum.Enum):
    pending = "pending"       # ожидает рассмотрения
    approved = "approved"     # одобрена
    rejected = "rejected"     # отклонена
    issued = "issued"         # материал выдан


class MaterialRequest(Base):
    __tablename__ = "material_request"

    request_id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    material_id = Column(Integer, ForeignKey("material.material_id"), nullable=False)
    quantity = Column(Float, nullable=False)
    reason = Column(Text, nullable=True)
    status = Column(Enum(RequestStatus), default=RequestStatus.pending, nullable=False)
    manager_comment = Column(Text, nullable=True)
    reviewed_by = Column(Integer, ForeignKey("employee.employee_id"), nullable=True)
    task_id = Column(Integer, ForeignKey("task.task_id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    employee = relationship("Employee", foreign_keys=[employee_id], backref="material_requests")
    reviewer = relationship("Employee", foreign_keys=[reviewed_by])
    material = relationship("Material", backref="requests")
    task = relationship("Task", backref="material_requests")
