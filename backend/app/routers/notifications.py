from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.notification import Notification
from app.models.employee import Employee
from app.models.user import User
from app.core.dependencies import get_current_user
from app.schemas.notification import NotificationOut

router = APIRouter(prefix="/notifications", tags=["Уведомления"])


@router.get("", response_model=list[NotificationOut])
def get_my_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.user_id == current_user.user_id).first()
    if not emp:
        return []
    return (
        db.query(Notification)
        .filter(Notification.employee_id == emp.employee_id)
        .order_by(Notification.created_at.desc())
        .all()
    )


@router.patch("/{notification_id}/read")
def mark_as_read(notification_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.user_id == current_user.user_id).first()
    notif = db.query(Notification).filter(
        Notification.notification_id == notification_id,
        Notification.employee_id == emp.employee_id,
    ).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"detail": "Прочитано"}


@router.patch("/read-all")
def mark_all_read(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    emp = db.query(Employee).filter(Employee.user_id == current_user.user_id).first()
    if emp:
        db.query(Notification).filter(
            Notification.employee_id == emp.employee_id,
            Notification.is_read == False,
        ).update({"is_read": True})
        db.commit()
    return {"detail": "Все уведомления отмечены как прочитанные"}
