from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from app.models.project import ProjectStatus


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    date_start: Optional[date] = None
    date_end: Optional[date] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    date_start: Optional[date] = None
    date_end: Optional[date] = None
    status: Optional[ProjectStatus] = None
    manager_id: Optional[int] = None


class MemberOut(BaseModel):
    employee_id: int
    full_name: str
    position: Optional[str] = None
    department: Optional[str] = None
    department_code: Optional[str] = None
    rating: Optional[float] = 0.0

    model_config = {"from_attributes": True}


class ProjectOut(BaseModel):
    project_id: int
    name: str
    description: Optional[str]
    date_start: Optional[date]
    date_end: Optional[date]
    status: ProjectStatus
    created_by: Optional[int]
    manager_id: Optional[int] = None
    manager_name: Optional[str] = None
    members: List[MemberOut] = []

    model_config = {"from_attributes": True}


class ProjectMemberAdd(BaseModel):
    employee_id: int


class ProjectSetManager(BaseModel):
    manager_id: Optional[int] = None
