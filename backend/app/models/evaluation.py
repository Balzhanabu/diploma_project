from sqlalchemy import Column, Integer, Float, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class TaskEvaluation(Base):
    __tablename__ = "task_evaluation"

    eval_id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("task.task_id"), unique=True, nullable=False)
    manager_id = Column(Integer, ForeignKey("employee.employee_id"), nullable=False)
    score = Column(Float, nullable=False)  # оценка 1–10
    comment = Column(Text, nullable=True)

    task = relationship("Task", back_populates="evaluation")
    manager = relationship("Employee", back_populates="evaluations_given", foreign_keys=[manager_id])
