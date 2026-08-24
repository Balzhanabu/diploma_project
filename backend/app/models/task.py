import enum
from sqlalchemy import Column, Integer, String, Text, Date, Enum, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class TaskStatus(str, enum.Enum):
    new = "new"
    in_progress = "in_progress"
    review = "review"
    completed = "completed"


class TaskPriority(str, enum.Enum):
    high = "high"
    medium = "medium"
    low = "low"


class Task(Base):
    __tablename__ = "task"

    task_id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("project.project_id"), nullable=False)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(Enum(TaskPriority), default=TaskPriority.medium, nullable=False)
    status = Column(Enum(TaskStatus), default=TaskStatus.new, nullable=False)
    progress_percent = Column(Float, default=0.0)
    date_start = Column(Date, nullable=True)
    date_end = Column(Date, nullable=True)

    project = relationship("Project", back_populates="tasks")
    assignee = relationship("Employee", back_populates="assigned_tasks")
    materials = relationship("TaskMaterial", back_populates="task", cascade="all, delete-orphan")
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")
    evaluation = relationship("TaskEvaluation", back_populates="task", uselist=False)


class TaskMaterial(Base):
    __tablename__ = "task_material"

    task_id = Column(Integer, ForeignKey("task.task_id"), primary_key=True)
    material_id = Column(Integer, ForeignKey("material.material_id"), primary_key=True)
    quantity_used = Column(Float, nullable=False, default=0.0)

    task = relationship("Task", back_populates="materials")
    material = relationship("Material", back_populates="task_usages")


class TaskComment(Base):
    __tablename__ = "task_comment"

    comment_id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("task.task_id"), nullable=False)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    task = relationship("Task", back_populates="comments")
    author = relationship("Employee", back_populates="comments")
