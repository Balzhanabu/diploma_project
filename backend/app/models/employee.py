from sqlalchemy import Column, Integer, String, Date, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Employee(Base):
    __tablename__ = "employee"

    employee_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("user.user_id"), unique=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    position = Column(String(150), nullable=True)
    birth_date = Column(Date, nullable=True)
    experience = Column(Integer, default=0)
    rating = Column(Float, default=0.0)
    department_id = Column(Integer, ForeignKey("department.department_id"), nullable=True)
    email = Column(String(255), nullable=True)
    hourly_rate = Column(Float, default=0.0)   # ставка в тенге/час для расчёта бюджета

    user = relationship("User", back_populates="employee")
    department = relationship("Department", back_populates="employees")
    created_projects = relationship("Project", foreign_keys="Project.created_by", back_populates="creator")
    managed_projects = relationship("Project", foreign_keys="Project.manager_id", back_populates="manager")
    assigned_tasks = relationship("Task", back_populates="assignee")
    project_memberships = relationship("ProjectEmployee", back_populates="employee")
    comments = relationship("TaskComment", back_populates="author")
    evaluations_given = relationship("TaskEvaluation", back_populates="manager", foreign_keys="TaskEvaluation.manager_id")
    notifications = relationship("Notification", back_populates="employee")
    personal_storage = relationship("EmployeeStorage", back_populates="employee")
