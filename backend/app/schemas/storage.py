from pydantic import BaseModel
from typing import Optional
from app.schemas.material import MaterialOut


class StorageCreate(BaseModel):
    material_id: int
    quantity: float = 0.0
    min_quantity: float = 0.0


class StorageUpdate(BaseModel):
    quantity: Optional[float] = None
    min_quantity: Optional[float] = None


class StorageOut(BaseModel):
    storage_id: int
    material_id: int
    quantity: float
    min_quantity: float
    material: Optional[MaterialOut] = None

    model_config = {"from_attributes": True}


class IssueToEmployee(BaseModel):
    employee_id: int
    material_id: int
    quantity: float


class EmployeeStorageOut(BaseModel):
    id: int
    employee_id: int
    material_id: int
    quantity: float
    material: Optional[MaterialOut] = None

    model_config = {"from_attributes": True}
