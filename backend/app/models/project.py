import enum
from sqlalchemy import Column, Integer, String, Text, Date, Enum, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class ProjectStatus(str, enum.Enum):
    planning = "planning"
    active = "active"
    completed = "completed"


class Project(Base):
    __tablename__ = "project"

    project_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    date_start = Column(Date, nullable=True)
    date_end = Column(Date, nullable=True)
    status = Column(Enum(ProjectStatus), default=ProjectStatus.planning, nullable=False)
    created_by = Column(Integer, ForeignKey("employee.employee_id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=True)

    creator = relationship("Employee", foreign_keys=[created_by], back_populates="created_projects")
    manager = relationship("Employee", foreign_keys=[manager_id], back_populates="managed_projects")
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")
    members = relationship("ProjectEmployee", back_populates="project", cascade="all, delete-orphan")


class ProjectEmployee(Base):
    __tablename__ = "project_employee"

    project_id = Column(Integer, ForeignKey("project.project_id"), primary_key=True)
    employee_id = Column(Integer, ForeignKey("employee.employee_id"), primary_key=True)

    project = relationship("Project", back_populates="members")
    employee = relationship("Employee", back_populates="project_memberships")
