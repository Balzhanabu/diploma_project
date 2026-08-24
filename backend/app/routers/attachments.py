import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.attachment import Attachment
from app.models.employee import Employee
from app.models.user import User
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.services import audit_service
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

router = APIRouter(prefix="/attachments", tags=["Вложения"])

ALLOWED_TYPES = {
    "image/jpeg", "image/png", "image/gif", "image/webp",
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/msword", "application/vnd.ms-excel",
    "text/plain",
}
MAX_SIZE = 20 * 1024 * 1024  # 20 MB


class AttachmentOut(BaseModel):
    attachment_id: int
    filename: str
    mime_type: Optional[str]
    file_size: int
    task_id: Optional[int]
    project_id: Optional[int]
    uploaded_by: int
    created_at: datetime
    model_config = {"from_attributes": True}


def _get_emp(db, user):
    emp = db.query(Employee).filter(Employee.user_id == user.user_id).first()
    if not emp:
        raise HTTPException(404, "Профиль не найден")
    return emp


@router.post("", response_model=AttachmentOut, status_code=201)
async def upload_file(
    file: UploadFile = File(...),
    task_id: Optional[int] = Form(None),
    project_id: Optional[int] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not task_id and not project_id:
        raise HTTPException(400, "Укажите task_id или project_id")

    content = await file.read()
    if len(content) > MAX_SIZE:
        raise HTTPException(400, "Файл слишком большой (макс. 20 МБ)")

    mime = file.content_type or "application/octet-stream"
    if mime not in ALLOWED_TYPES:
        raise HTTPException(400, f"Тип файла не разрешён: {mime}")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    ext = os.path.splitext(file.filename or "")[1]
    stored = f"{uuid.uuid4().hex}{ext}"
    path = os.path.join(settings.UPLOAD_DIR, stored)
    with open(path, "wb") as f:
        f.write(content)

    emp = _get_emp(db, current_user)
    att = Attachment(
        filename=file.filename,
        stored_name=stored,
        mime_type=mime,
        file_size=len(content),
        task_id=task_id,
        project_id=project_id,
        uploaded_by=emp.employee_id,
    )
    db.add(att)
    audit_service.log(db, current_user.user_id, "UPLOAD", "attachment", None,
                      {"file": file.filename, "task_id": task_id, "project_id": project_id})
    db.commit()
    db.refresh(att)
    return att


@router.get("/task/{task_id}", response_model=list[AttachmentOut])
def task_attachments(task_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(Attachment).filter(Attachment.task_id == task_id).all()


@router.get("/project/{project_id}", response_model=list[AttachmentOut])
def project_attachments(project_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(Attachment).filter(Attachment.project_id == project_id).all()


@router.get("/{attachment_id}/download")
def download(attachment_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    att = db.query(Attachment).filter(Attachment.attachment_id == attachment_id).first()
    if not att:
        raise HTTPException(404, "Файл не найден")
    path = os.path.join(settings.UPLOAD_DIR, att.stored_name)
    if not os.path.exists(path):
        raise HTTPException(404, "Файл удалён с диска")
    return FileResponse(path, filename=att.filename, media_type=att.mime_type)


@router.delete("/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    att = db.query(Attachment).filter(Attachment.attachment_id == attachment_id).first()
    if not att:
        raise HTTPException(404, "Файл не найден")
    path = os.path.join(settings.UPLOAD_DIR, att.stored_name)
    if os.path.exists(path):
        os.remove(path)
    db.delete(att)
    audit_service.log(db, current_user.user_id, "DELETE", "attachment", attachment_id,
                      {"file": att.filename})
    db.commit()
