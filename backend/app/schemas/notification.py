from pydantic import BaseModel
from datetime import datetime


class NotificationOut(BaseModel):
    notification_id: int
    employee_id: int
    message: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
