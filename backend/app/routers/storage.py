from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.storage import Storage, EmployeeStorage
from app.models.employee import Employee
from app.models.user import User, UserRole
from app.core.dependencies import get_current_user, require_manager
from app.schemas.storage import StorageCreate, StorageUpdate, StorageOut, IssueToEmployee, EmployeeStorageOut
from app.services.storage_service import issue_to_employee

router = APIRouter(prefix="/storage", tags=["Склад"])


@router.post("", response_model=StorageOut, status_code=201)
def add_to_storage(data: StorageCreate, db: Session = Depends(get_db), _=Depends(require_manager)):
    existing = db.query(Storage).filter(Storage.material_id == data.material_id).first()
    if existing:
        existing.quantity += data.quantity
        existing.min_quantity = data.min_quantity
        db.commit()
        db.refresh(existing)
        return existing
    entry = Storage(**data.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("", response_model=list[StorageOut])
def list_storage(db: Session = Depends(get_db), _=Depends(require_manager)):
    return db.query(Storage).all()


@router.patch("/{storage_id}", response_model=StorageOut)
def update_storage(storage_id: int, data: StorageUpdate, db: Session = Depends(get_db), _=Depends(require_manager)):
    entry = db.query(Storage).filter(Storage.storage_id == storage_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Запись склада не найдена")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(entry, field, value)
    db.commit()
    db.refresh(entry)
    return entry


@router.post("/issue", response_model=EmployeeStorageOut)
def issue_material(data: IssueToEmployee, db: Session = Depends(get_db), _=Depends(require_manager)):
    emp_stock = issue_to_employee(db, data.employee_id, data.material_id, data.quantity)
    db.commit()
    db.refresh(emp_stock)
    return emp_stock


@router.get("/employee/{employee_id}", response_model=list[EmployeeStorageOut])
def get_employee_storage(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.engineer:
        emp = db.query(Employee).filter(Employee.user_id == current_user.user_id).first()
        if not emp or emp.employee_id != employee_id:
            raise HTTPException(status_code=403, detail="Нет доступа к чужому складу")
    return db.query(EmployeeStorage).filter(EmployeeStorage.employee_id == employee_id).all()


@router.get("/my", response_model=list[EmployeeStorageOut])
def get_my_storage(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.user_id == current_user.user_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Профиль не найден")
    return db.query(EmployeeStorage).filter(EmployeeStorage.employee_id == emp.employee_id).all()
