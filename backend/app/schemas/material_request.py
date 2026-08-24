from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.material_request import RequestStatus


class RequestCreate(BaseModel):
    material_id: int
    quantity: float
    reason: Optional[str] = None
    task_id: Optional[int] = None


class RequestReview(BaseModel):
    status: RequestStatus   # approved | rejected
    comment: Optional[str] = None


class MaterialShort(BaseModel):
    material_id: int
    name: str
    unit: str
    model_config = {"from_attributes": True}


class EmployeeShort(BaseModel):
    employee_id: int
    full_name: str
    position: Optional[str] = None
    model_config = {"from_attributes": True}


class RequestOut(BaseModel):
    request_id: int
    quantity: float
    reason: Optional[str]
    status: RequestStatus
    manager_comment: Optional[str]
    task_id: Optional[int]
    created_at: datetime
    reviewed_at: Optional[datetime]
    employee: EmployeeShort
    material: MaterialShort
    reviewer: Optional[EmployeeShort]
    model_config = {"from_attributes": True}
