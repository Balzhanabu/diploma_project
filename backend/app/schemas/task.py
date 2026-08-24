from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import date, datetime
from app.models.task import TaskStatus, TaskPriority


class TaskMaterialIn(BaseModel):
    material_id: int
    quantity_used: float


class TaskMaterialOut(BaseModel):
    material_id: int
    quantity_used: float

    model_config = {"from_attributes": True}


class TaskCreate(BaseModel):
    project_id: int
    name: str
    description: Optional[str] = None
    priority: TaskPriority = TaskPriority.medium
    date_start: Optional[date] = None
    date_end: Optional[date] = None
    employee_id: Optional[int] = None
    materials: List[TaskMaterialIn] = []


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    status: Optional[TaskStatus] = None
    progress_percent: Optional[float] = None
    date_start: Optional[date] = None
    date_end: Optional[date] = None
    employee_id: Optional[int] = None
    materials: Optional[List[TaskMaterialIn]] = None

    @field_validator("progress_percent")
    @classmethod
    def validate_progress(cls, v):
        if v is not None and not (0 <= v <= 100):
            raise ValueError("Процент выполнения должен быть от 0 до 100")
        return v


class TaskOut(BaseModel):
    task_id: int
    project_id: int
    employee_id: Optional[int]
    name: str
    description: Optional[str]
    priority: TaskPriority
    status: TaskStatus
    progress_percent: float
    date_start: Optional[date]
    date_end: Optional[date]
    materials: List[TaskMaterialOut] = []

    model_config = {"from_attributes": True}


class CommentCreate(BaseModel):
    text: str


class CommentOut(BaseModel):
    comment_id: int
    task_id: int
    employee_id: int
    text: str
    created_at: datetime

    model_config = {"from_attributes": True}


class EvaluationCreate(BaseModel):
    score: float
    comment: Optional[str] = None

    @field_validator("score")
    @classmethod
    def validate_score(cls, v):
        if not (1 <= v <= 10):
            raise ValueError("Оценка должна быть от 1 до 10")
        return v


class EvaluationOut(BaseModel):
    eval_id: int
    task_id: int
    manager_id: int
    score: float
    comment: Optional[str]

    model_config = {"from_attributes": True}
