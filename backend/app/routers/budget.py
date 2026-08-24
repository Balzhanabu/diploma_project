from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.budget import ProjectBudget
from app.models.project import Project
from app.models.task import Task, TaskMaterial
from app.models.material import Material
from app.models.employee import Employee
from app.core.dependencies import require_admin
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

router = APIRouter(prefix="/budget", tags=["Бюджет проекта"])


class BudgetUpsert(BaseModel):
    planned_budget: float
    planned_labor: float = 0.0
    planned_materials: float = 0.0
    notes: Optional[str] = None


class BudgetOut(BaseModel):
    budget_id: int
    project_id: int
    planned_budget: float
    planned_labor: float
    planned_materials: float
    notes: Optional[str]
    actual_materials: float      # расчётный факт по материалам
    actual_labor: float          # расчётный факт по трудозатратам
    actual_total: float
    variance: float              # план - факт
    created_at: datetime
    updated_at: datetime
    model_config = {"from_attributes": True}


def _calc_actual(db: Session, project_id: int) -> tuple[float, float]:
    """Возвращает (actual_materials, actual_labor)."""
    tasks = db.query(Task).filter(Task.project_id == project_id).all()

    mat_cost = 0.0
    for task in tasks:
        for tm in task.materials:
            mat = db.query(Material).filter(Material.material_id == tm.material_id).first()
            if mat:
                mat_cost += tm.quantity_used * (mat.price or 0)

    labor_cost = 0.0
    for task in tasks:
        if task.employee_id and task.date_start and task.date_end:
            days = (task.date_end - task.date_start).days or 1
            hours = days * 8
            emp = db.query(Employee).filter(Employee.employee_id == task.employee_id).first()
            if emp:
                labor_cost += hours * (emp.hourly_rate or 0)

    return round(mat_cost, 2), round(labor_cost, 2)


@router.get("/{project_id}", response_model=BudgetOut)
def get_budget(project_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(404, "Проект не найден")

    budget = db.query(ProjectBudget).filter(ProjectBudget.project_id == project_id).first()
    if not budget:
        budget = ProjectBudget(project_id=project_id, planned_budget=0,
                               planned_labor=0, planned_materials=0)
        db.add(budget)
        db.commit()
        db.refresh(budget)

    actual_mat, actual_lab = _calc_actual(db, project_id)
    actual_total = actual_mat + actual_lab

    return {
        **{c.name: getattr(budget, c.name) for c in budget.__table__.columns},
        "actual_materials": actual_mat,
        "actual_labor": actual_lab,
        "actual_total": actual_total,
        "variance": budget.planned_budget - actual_total,
    }


@router.put("/{project_id}", response_model=BudgetOut)
def upsert_budget(project_id: int, data: BudgetUpsert,
                  db: Session = Depends(get_db), _=Depends(require_admin)):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(404, "Проект не найден")

    budget = db.query(ProjectBudget).filter(ProjectBudget.project_id == project_id).first()
    if budget:
        for k, v in data.model_dump().items():
            setattr(budget, k, v)
    else:
        budget = ProjectBudget(project_id=project_id, **data.model_dump())
        db.add(budget)
    db.commit()
    db.refresh(budget)

    actual_mat, actual_lab = _calc_actual(db, project_id)
    actual_total = actual_mat + actual_lab
    return {
        **{c.name: getattr(budget, c.name) for c in budget.__table__.columns},
        "actual_materials": actual_mat,
        "actual_labor": actual_lab,
        "actual_total": actual_total,
        "variance": budget.planned_budget - actual_total,
    }
