from sqlalchemy.orm import Session
from app.models.notification import Notification


def create_notification(db: Session, employee_id: int, message: str) -> Notification:
    notif = Notification(employee_id=employee_id, message=message)
    db.add(notif)
    db.flush()
    return notif
