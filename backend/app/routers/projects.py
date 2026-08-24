from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.project import Project, ProjectEmployee, ProjectStatus
from app.models.employee import Employee
from app.models.user import User, UserRole
from app.core.dependencies import get_current_user, require_manager
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectMemberAdd, ProjectSetManager

router = APIRouter(prefix="/projects", tags=["Проекты"])


def _get_employee(db: Session, user: User) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == user.user_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Профиль сотрудника не найден")
    return emp


def _serialize(project: Project) -> dict:
    members = []
    for pe in project.members:
        e = pe.employee
        members.append({
            "employee_id": e.employee_id,
            "full_name": e.full_name,
            "position": e.position,
            "department": e.department.name if e.department else None,
            "department_code": e.department.code if e.department else None,
            "rating": float(e.rating) if e.rating else 0.0,
        })
    manager_name = project.manager.full_name if project.manager else None
    return {
        "project_id": project.project_id,
        "name": project.name,
        "description": project.description,
        "date_start": project.date_start,
        "date_end": project.date_end,
        "status": project.status,
        "created_by": project.created_by,
        "manager_id": project.manager_id,
        "manager_name": manager_name,
        "members": members,
    }


@router.post("", status_code=201)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    emp = _get_employee(db, current_user)
    project = Project(**data.model_dump(), created_by=emp.employee_id, manager_id=emp.employee_id)
    db.add(project)
    db.flush()
    db.add(ProjectEmployee(project_id=project.project_id, employee_id=emp.employee_id))
    db.commit()
    db.refresh(project)
    return _serialize(project)


@router.get("")
def list_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role in (UserRole.admin, UserRole.manager):
        projects = db.query(Project).all()
    else:
        emp = _get_employee(db, current_user)
        projects = (
            db.query(Project)
            .join(ProjectEmployee)
            .filter(ProjectEmployee.employee_id == emp.employee_id)
            .all()
        )
    return [_serialize(p) for p in projects]


@router.get("/{project_id}")
def get_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    if current_user.role == UserRole.engineer:
        emp = _get_employee(db, current_user)
        member = db.query(ProjectEmployee).filter(
            ProjectEmployee.project_id == project_id,
            ProjectEmployee.employee_id == emp.employee_id,
        ).first()
        if not member:
            raise HTTPException(status_code=403, detail="Нет доступа к этому проекту")
    return _serialize(project)


@router.patch("/{project_id}")
def update_project(
    project_id: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return _serialize(project)


@router.post("/{project_id}/members", status_code=201)
def add_member(
    project_id: int,
    data: ProjectMemberAdd,
    db: Session = Depends(get_db),
    _=Depends(require_manager),
):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    emp = db.query(Employee).filter(Employee.employee_id == data.employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Сотрудник не найден")
    exists = db.query(ProjectEmployee).filter(
        ProjectEmployee.project_id == project_id,
        ProjectEmployee.employee_id == data.employee_id,
    ).first()
    if exists:
        raise HTTPException(status_code=400, detail="Сотрудник уже в проекте")
    db.add(ProjectEmployee(project_id=project_id, employee_id=data.employee_id))
    db.commit()
    db.refresh(project)
    return _serialize(project)


@router.delete("/{project_id}/members/{employee_id}", status_code=200)
def remove_member(
    project_id: int,
    employee_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_manager),
):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    pe = db.query(ProjectEmployee).filter(
        ProjectEmployee.project_id == project_id,
        ProjectEmployee.employee_id == employee_id,
    ).first()
    if not pe:
        raise HTTPException(status_code=404, detail="Участник не найден")
    db.delete(pe)
    db.commit()
    db.refresh(project)
    return _serialize(project)


@router.patch("/{project_id}/manager")
def set_manager(
    project_id: int,
    data: ProjectSetManager,
    db: Session = Depends(get_db),
    _=Depends(require_manager),
):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    if data.manager_id is not None:
        emp = db.query(Employee).filter(Employee.employee_id == data.manager_id).first()
        if not emp:
            raise HTTPException(status_code=404, detail="Сотрудник не найден")
    project.manager_id = data.manager_id
    db.commit()
    db.refresh(project)
    return _serialize(project)
