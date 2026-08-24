from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, BigInteger
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Attachment(Base):
    __tablename__ = "attachment"

    attachment_id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)       # оригинальное имя файла
    stored_name = Column(String(255), nullable=False)    # имя на диске (uuid)
    mime_type = Column(String(100), nullable=True)
    file_size = Column(BigInteger, default=0)
    task_id = Column(Integer, ForeignKey("task.task_id"), nullable=True)
    project_id = Column(Integer, ForeignKey("project.project_id"), nullable=True)
    uploaded_by = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    task = relationship("Task", backref="attachments")
    project = relationship("Project", backref="attachments")
    uploader = relationship("Employee", backref="uploaded_files")
