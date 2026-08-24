from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import require_any
from app.models.project import Project
from app.models.task import Task
from app.models.employee import Employee

router = APIRouter(prefix="/search", tags=["Поиск"])


@router.get("")
def global_search(
    q: str = Query(..., min_length=2),
    db: Session = Depends(get_db),
    _=Depends(require_any),
):
    pattern = f"%{q}%"

    projects = (
        db.query(Project)
        .filter(Project.name.ilike(pattern) | Project.description.ilike(pattern))
        .limit(10)
        .all()
    )

    tasks = (
        db.query(Task)
        .filter(Task.name.ilike(pattern) | Task.description.ilike(pattern))
        .limit(10)
        .all()
    )

    employees = (
        db.query(Employee)
        .filter(Employee.full_name.ilike(pattern) | Employee.position.ilike(pattern))
        .limit(10)
        .all()
    )

    return {
        "query": q,
        "projects": [
            {"project_id": p.project_id, "name": p.name, "status": p.status, "description": p.description}
            for p in projects
        ],
        "tasks": [
            {
                "task_id": t.task_id, "name": t.name, "status": t.status,
                "project_id": t.project_id, "priority": t.priority,
                "progress_percent": t.progress_percent,
            }
            for t in tasks
        ],
        "employees": [
            {
                "employee_id": e.employee_id, "full_name": e.full_name,
                "position": e.position,
                "department": e.department.name if e.department else None,
                "department_code": e.department.code if e.department else None,
                "rating": float(e.rating) if e.rating else 0.0,
            }
            for e in employees
        ],
    }
