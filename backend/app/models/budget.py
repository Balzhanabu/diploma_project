from sqlalchemy import Column, Integer, Float, Text, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class ProjectBudget(Base):
    __tablename__ = "project_budget"

    budget_id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("project.project_id"), unique=True, nullable=False)
    planned_budget = Column(Float, default=0.0)        # плановый бюджет (тенге)
    planned_labor = Column(Float, default=0.0)         # плановые трудозатраты (тенге)
    planned_materials = Column(Float, default=0.0)     # плановые затраты на материалы
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    project = relationship("Project", backref="budget", uselist=False)
