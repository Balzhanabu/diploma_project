from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import get_current_user, require_admin
from app.services.ml_service import (
    predict_task_duration, predict_material_quantity, predict_project_completion,
    generate_project_report, recommend_employees_for_task, recalculate_all_ratings,
    analyze_hypothetical_project, get_employee_rating_breakdown,
)

router = APIRouter(prefix="/analytics", tags=["Аналитика и ИИ"])


class HypotheticalInput(BaseModel):
    name: str = ""
    description: str = ""
    priority: str = "medium"
    num_tasks: int = 10
    num_material_types: int = 3
    team_size: int = 3
    deadline_days: Optional[int] = None
    manager_id: Optional[int] = None
    contract_value: Optional[float] = None


@router.get("/predict/task-duration")
def predict_duration(
    priority: str = "medium",
    num_materials: int = 3,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    days = predict_task_duration(db, priority, num_materials)
    if days is None:
        return {"message": "Недостаточно данных для прогноза. Нужно минимум 3 завершённые задачи.", "days": None}
    return {"priority": priority, "predicted_duration_days": days}


@router.get("/predict/material-quantity")
def predict_materials(
    priority: str = "medium",
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    quantity = predict_material_quantity(db, priority)
    if quantity is None:
        return {"message": "Недостаточно данных для прогноза.", "quantity": None}
    return {"priority": priority, "predicted_quantity": quantity}


@router.get("/predict/project/{project_id}")
def predict_project(
    project_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    result = predict_project_completion(db, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Проект не найден или задачи отсутствуют")
    return result


@router.get("/predict/project/{project_id}/report")
def project_report(
    project_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    result = generate_project_report(db, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Проект не найден")
    return result


@router.post("/predict/hypothetical")
def predict_hypothetical(
    data: HypotheticalInput,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return analyze_hypothetical_project(
        db=db,
        name=data.name,
        description=data.description,
        priority=data.priority,
        num_tasks=data.num_tasks,
        num_material_types=data.num_material_types,
        team_size=data.team_size,
        deadline_days=data.deadline_days,
        manager_id=data.manager_id,
        contract_value=data.contract_value,
    )


@router.get("/recommend-employee/{task_id}")
def recommend_employee(
    task_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    result = recommend_employees_for_task(db, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    return result


@router.get("/employee-rating/{employee_id}")
def employee_rating_breakdown(
    employee_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    result = get_employee_rating_breakdown(db, employee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    return result


@router.post("/recalculate-ratings")
def recalculate_ratings(
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    count = recalculate_all_ratings(db)
    return {"updated": count, "message": f"Рейтинги пересчитаны для {count} сотрудников"}
