from pydantic import BaseModel
from typing import Optional
from datetime import date
from app.schemas.department import DepartmentOut


class EmployeeCreate(BaseModel):
    user_id: int
    full_name: str
    position: Optional[str] = None
    birth_date: Optional[date] = None
    experience: Optional[int] = 0
    department_id: Optional[int] = None
    email: Optional[str] = None
    hourly_rate: Optional[float] = 0.0


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    position: Optional[str] = None
    birth_date: Optional[date] = None
    experience: Optional[int] = None
    department_id: Optional[int] = None
    email: Optional[str] = None
    hourly_rate: Optional[float] = None


class EmployeeOut(BaseModel):
    employee_id: int
    user_id: int
    full_name: str
    position: Optional[str]
    birth_date: Optional[date]
    experience: int
    rating: float
    department_id: Optional[int]
    department: Optional[DepartmentOut]
    email: Optional[str]
    hourly_rate: Optional[float] = 0.0

    model_config = {"from_attributes": True}
