from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.storage import Storage, EmployeeStorage
from app.models.task import TaskMaterial
from app.services.notification_service import create_notification
from app.models.employee import Employee
from app.models.user import UserRole


def write_off_materials(db: Session, task_materials: List[TaskMaterial]) -> None:
    """Списать материалы с общего склада при сохранении/завершении задачи."""
    for tm in task_materials:
        entry = db.query(Storage).filter(Storage.material_id == tm.material_id).first()
        if not entry:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Материал {tm.material_id} не найден на складе",
            )
        if entry.quantity < tm.quantity_used:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Недостаточно материала '{entry.material.name}' на складе. "
                    f"Доступно: {entry.quantity} {entry.material.unit}, "
                    f"требуется: {tm.quantity_used}"
                ),
            )
        entry.quantity -= tm.quantity_used

        if entry.quantity < entry.min_quantity:
            _notify_managers_low_stock(db, entry)

    db.flush()


def _notify_managers_low_stock(db: Session, entry: Storage) -> None:
    managers = (
        db.query(Employee)
        .join(Employee.user)
        .filter(Employee.user.has(role=UserRole.manager))
        .all()
    )
    for manager in managers:
        create_notification(
            db,
            manager.employee_id,
            f"Остаток материала «{entry.material.name}» ({entry.quantity} {entry.material.unit}) "
            f"ниже минимального порога ({entry.min_quantity}).",
        )


def issue_to_employee(db: Session, employee_id: int, material_id: int, quantity: float) -> EmployeeStorage:
    """Менеджер вручную выдаёт материал монтажнику."""
    storage = db.query(Storage).filter(Storage.material_id == material_id).first()
    if not storage or storage.quantity < quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Недостаточно материала на общем складе",
        )
    storage.quantity -= quantity

    emp_stock = (
        db.query(EmployeeStorage)
        .filter(EmployeeStorage.employee_id == employee_id, EmployeeStorage.material_id == material_id)
        .first()
    )
    if emp_stock:
        emp_stock.quantity += quantity
    else:
        emp_stock = EmployeeStorage(employee_id=employee_id, material_id=material_id, quantity=quantity)
        db.add(emp_stock)

    if storage.quantity < storage.min_quantity:
        _notify_managers_low_stock(db, storage)

    db.flush()
    return emp_stock
