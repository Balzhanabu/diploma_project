from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.department import Department
from app.models.employee import Employee
from app.core.dependencies import require_admin, require_manager, require_any
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentOut
from app.schemas.employee import EmployeeOut

router = APIRouter(prefix="/departments", tags=["Отделы"])


@router.get("", response_model=list[DepartmentOut])
def list_departments(db: Session = Depends(get_db), _=Depends(require_any)):
    return db.query(Department).order_by(Department.name).all()


@router.post("", response_model=DepartmentOut, status_code=201)
def create_department(data: DepartmentCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(Department).filter(Department.code == data.code).first():
        raise HTTPException(status_code=400, detail="Отдел с таким кодом уже существует")
    dept = Department(**data.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept


@router.get("/{department_id}", response_model=DepartmentOut)
def get_department(department_id: int, db: Session = Depends(get_db), _=Depends(require_any)):
    dept = db.query(Department).filter(Department.department_id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Отдел не найден")
    return dept


@router.get("/{department_id}/employees", response_model=list[EmployeeOut])
def get_department_employees(department_id: int, db: Session = Depends(get_db), _=Depends(require_any)):
    return db.query(Employee).filter(Employee.department_id == department_id).all()


@router.patch("/{department_id}", response_model=DepartmentOut)
def update_department(department_id: int, data: DepartmentUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    dept = db.query(Department).filter(Department.department_id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Отдел не найден")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(dept, field, value)
    db.commit()
    db.refresh(dept)
    return dept


@router.delete("/{department_id}", status_code=204)
def delete_department(department_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    dept = db.query(Department).filter(Department.department_id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Отдел не найден")
    db.delete(dept)
    db.commit()
