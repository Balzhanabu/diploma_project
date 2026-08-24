from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.message import Message, MessageRecipient, RecipientType
from app.models.employee import Employee
from app.models.department import Department
from app.models.user import User, UserRole
from app.core.dependencies import get_current_user
from app.schemas.message import MessageSend, MessageOut

router = APIRouter(prefix="/messages", tags=["Сообщения"])


def _get_emp(db: Session, user: User) -> Employee:
    emp = db.query(Employee).filter(Employee.user_id == user.user_id).first()
    if not emp:
        raise HTTPException(404, "Профиль сотрудника не найден")
    return emp


def _build_out(msg: Message, delivery: MessageRecipient | None) -> dict:
    """Собирает MessageOut-совместимый dict, добавляя is_read из delivery."""
    data = {
        "message_id": msg.message_id,
        "subject": msg.subject,
        "body": msg.body,
        "recipient_type": msg.recipient_type,
        "recipient_employee_id": msg.recipient_employee_id,
        "recipient_department_id": msg.recipient_department_id,
        "parent_id": msg.parent_id,
        "created_at": msg.created_at,
        "is_read": delivery.is_read if delivery else None,
        "sender": msg.sender,
        "recipient_employee": msg.recipient_employee,
        "recipient_department": msg.recipient_department,
    }
    return data


@router.post("", status_code=201)
def send_message(data: MessageSend, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    sender = _get_emp(db, current_user)

    # Валидация
    if data.recipient_type == RecipientType.personal:
        if not data.recipient_employee_id:
            raise HTTPException(400, "Укажите получателя (recipient_employee_id)")
        if not db.query(Employee).filter(Employee.employee_id == data.recipient_employee_id).first():
            raise HTTPException(404, "Получатель не найден")

    if data.recipient_type == RecipientType.department:
        if not data.recipient_department_id:
            raise HTTPException(400, "Укажите отдел (recipient_department_id)")
        if not db.query(Department).filter(Department.department_id == data.recipient_department_id).first():
            raise HTTPException(404, "Отдел не найден")

    msg = Message(
        sender_id=sender.employee_id,
        subject=data.subject,
        body=data.body,
        recipient_type=data.recipient_type,
        recipient_employee_id=data.recipient_employee_id,
        recipient_department_id=data.recipient_department_id,
        parent_id=data.parent_id,
    )
    db.add(msg)
    db.flush()

    # Fan-out: создаём MessageRecipient для каждого получателя
    recipient_ids: set[int] = set()

    if data.recipient_type == RecipientType.personal:
        recipient_ids.add(data.recipient_employee_id)

    elif data.recipient_type == RecipientType.department:
        members = db.query(Employee).filter(Employee.department_id == data.recipient_department_id).all()
        recipient_ids.update(e.employee_id for e in members)

    elif data.recipient_type == RecipientType.admin:
        admins = (
            db.query(Employee)
            .join(Employee.user)
            .filter(User.role == UserRole.admin)
            .all()
        )
        recipient_ids.update(e.employee_id for e in admins)

    # Не доставляем сообщение самому себе (кроме случая отдела)
    if data.recipient_type == RecipientType.personal:
        recipient_ids.discard(sender.employee_id)

    for emp_id in recipient_ids:
        db.add(MessageRecipient(message_id=msg.message_id, employee_id=emp_id))

    db.commit()
    db.refresh(msg)
    return {"message_id": msg.message_id, "recipients": len(recipient_ids)}


@router.get("/inbox", response_model=list[MessageOut])
def inbox(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    rows = (
        db.query(Message, MessageRecipient)
        .join(MessageRecipient, MessageRecipient.message_id == Message.message_id)
        .filter(
            MessageRecipient.employee_id == emp.employee_id,
            MessageRecipient.deleted == False,
        )
        .order_by(Message.created_at.desc())
        .all()
    )
    result = []
    for msg, delivery in rows:
        result.append(_build_out(msg, delivery))
    return result


@router.get("/sent", response_model=list[MessageOut])
def sent(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    msgs = (
        db.query(Message)
        .filter(Message.sender_id == emp.employee_id)
        .order_by(Message.created_at.desc())
        .all()
    )
    return [_build_out(m, None) for m in msgs]


@router.get("/unread-count")
def unread_count(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    count = (
        db.query(MessageRecipient)
        .filter(
            MessageRecipient.employee_id == emp.employee_id,
            MessageRecipient.is_read == False,
            MessageRecipient.deleted == False,
        )
        .count()
    )
    return {"unread": count}


@router.get("/{message_id}", response_model=MessageOut)
def get_message(message_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    msg = db.query(Message).filter(Message.message_id == message_id).first()
    if not msg:
        raise HTTPException(404, "Сообщение не найдено")

    # Получатель или отправитель
    delivery = (
        db.query(MessageRecipient)
        .filter(
            MessageRecipient.message_id == message_id,
            MessageRecipient.employee_id == emp.employee_id,
        )
        .first()
    )
    is_sender = msg.sender_id == emp.employee_id
    if not delivery and not is_sender:
        raise HTTPException(403, "Нет доступа к этому сообщению")

    # Отмечаем как прочитанное
    if delivery and not delivery.is_read:
        delivery.is_read = True
        db.commit()

    return _build_out(msg, delivery)


@router.patch("/{message_id}/read")
def mark_read(message_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    delivery = db.query(MessageRecipient).filter(
        MessageRecipient.message_id == message_id,
        MessageRecipient.employee_id == emp.employee_id,
    ).first()
    if delivery:
        delivery.is_read = True
        db.commit()
    return {"detail": "Прочитано"}


@router.delete("/{message_id}", status_code=204)
def delete_message(message_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    emp = _get_emp(db, current_user)
    delivery = db.query(MessageRecipient).filter(
        MessageRecipient.message_id == message_id,
        MessageRecipient.employee_id == emp.employee_id,
    ).first()
    if delivery:
        delivery.deleted = True
        db.commit()
    return
