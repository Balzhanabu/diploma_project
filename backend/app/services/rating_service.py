from datetime import date
from sqlalchemy.orm import Session
from app.models.employee import Employee
from app.models.task import Task, TaskStatus
from app.models.evaluation import TaskEvaluation


def recalculate_rating(db: Session, employee_id: int) -> float:
    """
    Рейтинг = среднее((score / 10) * 0.7 + deadline_factor * 0.3) * 10
    deadline_factor: 1.0 — сдано вовремя, 0.5 — просрочено
    """
    tasks = (
        db.query(Task)
        .filter(Task.employee_id == employee_id, Task.status == TaskStatus.completed)
        .all()
    )
    if not tasks:
        return 0.0

    scores = []
    for task in tasks:
        eval_record = db.query(TaskEvaluation).filter(TaskEvaluation.task_id == task.task_id).first()
        score_norm = (eval_record.score / 10.0) if eval_record else 0.5

        deadline_factor = 1.0
        if task.date_end and task.status == TaskStatus.completed:
            today = date.today()
            if today > task.date_end:
                deadline_factor = 0.5

        composite = score_norm * 0.7 + deadline_factor * 0.3
        scores.append(composite)

    rating = round(sum(scores) / len(scores) * 10, 2)

    employee = db.query(Employee).filter(Employee.employee_id == employee_id).first()
    if employee:
        employee.rating = rating
        db.flush()

    return rating
