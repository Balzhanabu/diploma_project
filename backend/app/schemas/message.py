from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.message import RecipientType


class MessageSend(BaseModel):
    subject: Optional[str] = None
    body: str
    recipient_type: RecipientType
    recipient_employee_id: Optional[int] = None    # для personal
    recipient_department_id: Optional[int] = None  # для department
    parent_id: Optional[int] = None                # ответ


class SenderOut(BaseModel):
    employee_id: int
    full_name: str
    position: Optional[str] = None

    model_config = {"from_attributes": True}


class DeptOut(BaseModel):
    department_id: int
    name: str
    code: str

    model_config = {"from_attributes": True}


class MessageOut(BaseModel):
    message_id: int
    subject: Optional[str]
    body: str
    recipient_type: RecipientType
    recipient_employee_id: Optional[int]
    recipient_department_id: Optional[int]
    parent_id: Optional[int]
    created_at: datetime
    is_read: Optional[bool] = None          # заполняется из MessageRecipient
    sender: SenderOut
    recipient_employee: Optional[SenderOut] = None
    recipient_department: Optional[DeptOut] = None

    model_config = {"from_attributes": True}
