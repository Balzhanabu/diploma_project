from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.task import Task, TaskMaterial, TaskComment, TaskStatus
from app.models.project import Project, ProjectEmployee
from app.models.employee import Employee
from app.models.user import User, UserRole
from app.core.dependencies import get_current_user, require_manager
from app.schemas.task import (
    TaskCreate, TaskUpdate, TaskOut,
    CommentCreate, CommentOut,
    EvaluationCreate, EvaluationOut,
)
from app.models.evaluation import TaskEvaluation
from app.services.storage_service import write_off_materials
from app.services.rating_service import recalculate_rating
from app.services.notification_service import create_notification

router = APIRouter(prefix="/tasks", tags=["Задачи"])


def _get_employee(db: Session, user: User) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == user.user_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Профиль сотрудника не найден")
    return emp


@router.post("", response_model=TaskOut, status_code=201)
def create_task(data: TaskCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.project_id == data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    task = Task(
        project_id=data.project_id,
        employee_id=data.employee_id,
        name=data.name,
        description=data.description,
        priority=data.priority,
        date_start=data.date_start,
        date_end=data.date_end,
    )
    db.add(task)
    db.flush()

    for mat in data.materials:
        db.add(TaskMaterial(task_id=task.task_id, material_id=mat.material_id, quantity_used=mat.quantity_used))
    db.flush()

    if data.materials:
        write_off_materials(db, task.materials)

    if data.employee_id:
        create_notification(db, data.employee_id, f"Вам назначена задача: «{task.name}»")

    db.commit()
    db.refresh(task)
    return task


@router.get("", response_model=list[TaskOut])
def list_tasks(
    project_id: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Task)
    if project_id:
        query = query.filter(Task.project_id == project_id)
    if current_user.role == UserRole.engineer:
        emp = _get_employee(db, current_user)
        query = query.filter(Task.employee_id == emp.employee_id)
    return query.all()


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    if current_user.role == UserRole.engineer:
        emp = _get_employee(db, current_user)
        if task.employee_id != emp.employee_id:
            raise HTTPException(status_code=403, detail="Нет доступа к этой задаче")
    return task


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    for field in ("name", "description", "priority", "status", "progress_percent", "date_start", "date_end", "employee_id"):
        value = getattr(data, field, None)
        if value is not None:
            setattr(task, field, value)

    if data.materials is not None:
        db.query(TaskMaterial).filter(TaskMaterial.task_id == task_id).delete()
        db.flush()
        for mat in data.materials:
            db.add(TaskMaterial(task_id=task_id, material_id=mat.material_id, quantity_used=mat.quantity_used))
        db.flush()
        write_off_materials(db, task.materials)

    if data.status == TaskStatus.completed and task.employee_id:
        recalculate_rating(db, task.employee_id)

    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/comments", response_model=CommentOut, status_code=201)
def add_comment(
    task_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    emp = _get_employee(db, current_user)
    comment = TaskComment(task_id=task_id, employee_id=emp.employee_id, text=data.text)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment


@router.get("/{task_id}/comments", response_model=list[CommentOut])
def get_comments(task_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(TaskComment).filter(TaskComment.task_id == task_id).all()


@router.post("/{task_id}/evaluate", response_model=EvaluationOut, status_code=201)
def evaluate_task(
    task_id: int,
    data: EvaluationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager),
):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    if task.status != TaskStatus.completed:
        raise HTTPException(status_code=400, detail="Можно оценивать только завершённые задачи")
    if db.query(TaskEvaluation).filter(TaskEvaluation.task_id == task_id).first():
        raise HTTPException(status_code=400, detail="Задача уже оценена")
    emp = _get_employee(db, current_user)
    evaluation = TaskEvaluation(task_id=task_id, manager_id=emp.employee_id, **data.model_dump())
    db.add(evaluation)
    db.flush()
    if task.employee_id:
        recalculate_rating(db, task.employee_id)
    db.commit()
    db.refresh(evaluation)
    return evaluation
