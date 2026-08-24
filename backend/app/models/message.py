import enum
from sqlalchemy import Column, Integer, String, Text, Boolean, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class RecipientType(str, enum.Enum):
    personal = "personal"        # конкретному сотруднику
    department = "department"    # всему отделу
    admin = "admin"              # всем администраторам


class Message(Base):
    __tablename__ = "message"

    message_id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    subject = Column(String(255), nullable=True)
    body = Column(Text, nullable=False)
    recipient_type = Column(Enum(RecipientType), nullable=False)
    # Контекст: кому было адресовано (для отображения в "Отправленных")
    recipient_employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=True)
    recipient_department_id = Column(Integer, ForeignKey("department.department_id"), nullable=True)
    # Ответ на сообщение
    parent_id = Column(Integer, ForeignKey("message.message_id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    sender = relationship("Employee", foreign_keys=[sender_id], backref="sent_messages")
    recipient_employee = relationship("Employee", foreign_keys=[recipient_employee_id])
    recipient_department = relationship("Department")
    parent = relationship("Message", remote_side="Message.message_id", foreign_keys=[parent_id])
    deliveries = relationship("MessageRecipient", back_populates="message", cascade="all, delete-orphan")


class MessageRecipient(Base):
    """Доставка сообщения конкретному сотруднику (fan-out). Хранит статус прочтения."""
    __tablename__ = "message_recipient"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("message.message_id"), nullable=False)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    deleted = Column(Boolean, default=False, nullable=False)

    message = relationship("Message", back_populates="deliveries")
    employee = relationship("Employee")
