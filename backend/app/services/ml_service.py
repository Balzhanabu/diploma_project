"""
Интеллектуальный модуль прогнозирования и аналитики.
"""
from typing import Optional
import numpy as np
from sqlalchemy.orm import Session
from app.models.task import Task, TaskStatus, TaskMaterial


def _completed_tasks_features(db: Session):
    tasks = db.query(Task).filter(Task.status == TaskStatus.completed).all()
    X, y_days, y_materials = [], [], []
    for t in tasks:
        if not t.date_start or not t.date_end:
            continue
        duration = (t.date_end - t.date_start).days
        if duration <= 0:
            continue
        total_materials = sum(tm.quantity_used for tm in t.materials)
        priority_map = {"high": 3, "medium": 2, "low": 1}
        X.append([priority_map.get(t.priority.value, 2), len(t.materials), total_materials])
        y_days.append(duration)
        y_materials.append(total_materials)
    return X, y_days, y_materials


def predict_task_duration(db: Session, priority: str, num_materials: int) -> Optional[float]:
    X, y_days, _ = _completed_tasks_features(db)
    if len(X) < 3:
        return None
    try:
        from sklearn.linear_model import LinearRegression
        model = LinearRegression()
        model.fit(np.array(X), np.array(y_days))
        priority_map = {"high": 3, "medium": 2, "low": 1}
        pred = model.predict([[priority_map.get(priority, 2), num_materials, num_materials * 2]])
        return max(1.0, round(float(pred[0]), 1))
    except Exception:
        return round(np.mean(y_days), 1)


def predict_material_quantity(db: Session, priority: str) -> Optional[float]:
    X, _, y_materials = _completed_tasks_features(db)
    if len(X) < 3:
        return None
    try:
        from sklearn.linear_model import LinearRegression
        model = LinearRegression()
        model.fit(np.array(X), np.array(y_materials))
        priority_map = {"high": 3, "medium": 2, "low": 1}
        pred = model.predict([[priority_map.get(priority, 2), 3, 10]])
        return max(1.0, round(float(pred[0]), 1))
    except Exception:
        return round(np.mean(y_materials), 1)


def predict_project_completion(db: Session, project_id: int) -> Optional[dict]:
    from datetime import date, timedelta
    from app.models.project import Project

    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project or not project.tasks:
        return None

    tasks = project.tasks
    total = len(tasks)
    completed = sum(1 for t in tasks if t.status == TaskStatus.completed)
    avg_progress = sum(t.progress_percent for t in tasks) / total if total else 0

    remaining_tasks = [t for t in tasks if t.status != TaskStatus.completed]
    X, y_days, _ = _completed_tasks_features(db)
    avg_duration = round(np.mean(y_days), 1) if y_days else 7.0

    estimated_days = len(remaining_tasks) * avg_duration
    predicted_end = date.today() + timedelta(days=int(estimated_days))

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "avg_progress": round(avg_progress, 1),
        "estimated_remaining_days": estimated_days,
        "predicted_end_date": predicted_end.isoformat(),
        "original_end_date": project.date_end.isoformat() if project.date_end else None,
        "is_delayed": bool(project.date_end and predicted_end > project.date_end),
    }


def calculate_employee_rating(db: Session, employee_id: int) -> float:
    """
    Комплексный рейтинг (0–10):
      40% — оценки менеджеров
      35% — процент закрытых задач
      15% — активность
      10% — стаж
    """
    try:
        from app.models.evaluation import TaskEvaluation
        from app.models.employee import Employee

        emp = db.query(Employee).filter(Employee.employee_id == employee_id).first()
        if not emp:
            return 5.0

        evals = (
            db.query(TaskEvaluation)
            .join(Task, Task.task_id == TaskEvaluation.task_id)
            .filter(Task.employee_id == employee_id)
            .all()
        )
        eval_score = (sum(e.score for e in evals) / len(evals)) if evals else 5.0

        total_tasks = db.query(Task).filter(Task.employee_id == employee_id).count()
        completed_tasks = db.query(Task).filter(
            Task.employee_id == employee_id,
            Task.status == TaskStatus.completed,
        ).count()
        completion_rate = (completed_tasks / total_tasks) if total_tasks > 0 else 0.5

        activity_score = min(completed_tasks / 5.0, 1.0) * 10
        exp_score = min((emp.experience or 0) / 15.0, 1.0) * 10

        rating = (
            eval_score * 0.40
            + completion_rate * 10 * 0.35
            + activity_score * 0.15
            + exp_score * 0.10
        )
        return round(min(max(rating, 0.0), 10.0), 2)
    except Exception:
        return 5.0


def recalculate_all_ratings(db: Session) -> int:
    from app.models.employee import Employee
    employees = db.query(Employee).all()
    for emp in employees:
        emp.rating = calculate_employee_rating(db, emp.employee_id)
    db.commit()
    return len(employees)


def get_employee_rating_breakdown(db: Session, employee_id: int) -> Optional[dict]:
    """Расшифровка рейтинга по 4 компонентам."""
    try:
        from app.models.evaluation import TaskEvaluation
        from app.models.employee import Employee

        emp = db.query(Employee).filter(Employee.employee_id == employee_id).first()
        if not emp:
            return None

        evals = (
            db.query(TaskEvaluation)
            .join(Task, Task.task_id == TaskEvaluation.task_id)
            .filter(Task.employee_id == employee_id)
            .all()
        )
        eval_score = (sum(e.score for e in evals) / len(evals)) if evals else 5.0

        total_tasks = db.query(Task).filter(Task.employee_id == employee_id).count()
        completed_tasks = db.query(Task).filter(
            Task.employee_id == employee_id,
            Task.status == TaskStatus.completed,
        ).count()
        active_tasks = db.query(Task).filter(
            Task.employee_id == employee_id,
            Task.status.in_([TaskStatus.new, TaskStatus.in_progress, TaskStatus.review]),
        ).count()
        completion_rate = (completed_tasks / total_tasks) if total_tasks > 0 else 0.5

        activity_raw = min(completed_tasks / 5.0, 1.0) * 10
        exp_raw = min((emp.experience or 0) / 15.0, 1.0) * 10

        final = calculate_employee_rating(db, employee_id)

        return {
            "employee_id": employee_id,
            "full_name": emp.full_name,
            "position": emp.position,
            "rating": final,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "active_tasks": active_tasks,
            "evals_count": len(evals),
            "components": [
                {
                    "label": "Оценки менеджеров",
                    "weight": 40,
                    "raw_score": round(eval_score, 2),
                    "contribution": round(eval_score * 0.40, 2),
                    "detail": f"{len(evals)} оценок, среднее {round(eval_score, 1)}/10",
                },
                {
                    "label": "Выполненные задачи",
                    "weight": 35,
                    "raw_score": round(completion_rate * 10, 2),
                    "contribution": round(completion_rate * 10 * 0.35, 2),
                    "detail": f"{completed_tasks} из {total_tasks} ({round(completion_rate * 100)}%)",
                },
                {
                    "label": "Активность",
                    "weight": 15,
                    "raw_score": round(activity_raw, 2),
                    "contribution": round(activity_raw * 0.15, 2),
                    "detail": f"{completed_tasks} закрытых задач",
                },
                {
                    "label": "Стаж",
                    "weight": 10,
                    "raw_score": round(exp_raw, 2),
                    "contribution": round(exp_raw * 0.10, 2),
                    "detail": f"{emp.experience or 0} лет",
                },
            ],
        }
    except Exception:
        return None


def recommend_employees_for_task(db: Session, task_id: int) -> list:
    from app.models.employee import Employee

    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        return []

    employees = db.query(Employee).all()
    result = []
    for emp in employees:
        active = db.query(Task).filter(
            Task.employee_id == emp.employee_id,
            Task.status.in_([TaskStatus.new, TaskStatus.in_progress, TaskStatus.review]),
        ).count()
        workload_score = max(0.0, 10.0 - active * 2)
        rating = float(emp.rating) if emp.rating else 5.0
        score = rating * 0.6 + workload_score * 0.4
        result.append({
            "employee_id": emp.employee_id,
            "full_name": emp.full_name,
            "position": emp.position,
            "department": emp.department.name if emp.department else None,
            "department_code": emp.department.code if emp.department else None,
            "rating": round(rating, 1),
            "active_tasks": active,
            "hourly_rate": float(emp.hourly_rate) if emp.hourly_rate else 0.0,
            "score": round(score, 2),
        })

    result.sort(key=lambda x: x["score"], reverse=True)
    return result[:10]


def _top_candidates(db: Session, limit: int = 8) -> list:
    """Топ сотрудников по score (рейтинг + нагрузка) — без привязки к задаче."""
    from app.models.employee import Employee
    employees = db.query(Employee).all()
    result = []
    for emp in employees:
        active = db.query(Task).filter(
            Task.employee_id == emp.employee_id,
            Task.status.in_([TaskStatus.new, TaskStatus.in_progress, TaskStatus.review]),
        ).count()
        workload_score = max(0.0, 10.0 - active * 2)
        rating = float(emp.rating) if emp.rating else 5.0
        score = rating * 0.6 + workload_score * 0.4
        result.append({
            "employee_id": emp.employee_id,
            "full_name": emp.full_name,
            "position": emp.position,
            "department": emp.department.name if emp.department else None,
            "department_code": emp.department.code if emp.department else None,
            "rating": round(rating, 1),
            "active_tasks": active,
            "hourly_rate": float(emp.hourly_rate) if emp.hourly_rate else 0.0,
            "score": round(score, 2),
        })
    result.sort(key=lambda x: x["score"], reverse=True)
    return result[:limit]


def analyze_hypothetical_project(
    db: Session,
    name: str,
    description: str,
    priority: str,
    num_tasks: int,
    num_material_types: int,
    team_size: int,
    deadline_days: Optional[int],
    manager_id: Optional[int],
    contract_value: Optional[float] = None,
) -> dict:
    """Полный AI-анализ гипотетического (ещё не созданного) проекта."""
    from datetime import date, timedelta
    from app.models.employee import Employee

    # ── 1. Прогноз длительности одной задачи ──────────────────────────
    X, y_days, y_materials = _completed_tasks_features(db)
    avg_task_duration = round(np.mean(y_days), 1) if y_days else 7.0
    avg_mat_per_task = round(np.mean(y_materials), 1) if y_materials else 5.0

    priority_map = {"high": 3, "medium": 2, "low": 1}
    p_val = priority_map.get(priority, 2)

    if len(X) >= 3:
        try:
            import importlib
            LinearRegression = importlib.import_module("sklearn.linear_model").LinearRegression
            model = LinearRegression()
            model.fit(np.array(X), np.array(y_days))
            avg_task_duration = max(1.0, round(float(
                model.predict([[p_val, num_material_types, num_material_types * 2]])[0]
            ), 1))
        except Exception:
            pass

    # Параллельное выполнение: задачи делятся на команду
    effective_team = max(team_size, 1)
    estimated_project_days = round((num_tasks * avg_task_duration) / effective_team, 0)
    predicted_end = date.today() + timedelta(days=int(estimated_project_days))

    # ── 2. Проверка по дедлайну ─────────────────────────────────────────
    deadline_date = None
    is_feasible = True
    feasibility_gap = None
    if deadline_days and deadline_days > 0:
        deadline_date = date.today() + timedelta(days=deadline_days)
        feasibility_gap = deadline_days - estimated_project_days
        is_feasible = feasibility_gap >= 0

    # ── 3. Оценка бюджета ───────────────────────────────────────────────
    top_employees = _top_candidates(db, limit=team_size if team_size <= 10 else 10)
    avg_hourly = np.mean([e["hourly_rate"] for e in top_employees if e["hourly_rate"] > 0]) if top_employees else 3500.0
    work_hours_per_day = 8
    estimated_labor_cost = round(avg_hourly * work_hours_per_day * estimated_project_days * effective_team, 0)

    # Стоимость материалов — из справочника
    from app.models.material import Material
    materials = db.query(Material).filter(Material.price.isnot(None), Material.price > 0).all()
    avg_material_price = np.mean([float(m.price) for m in materials]) if materials else 5000.0
    estimated_material_cost = round(avg_material_price * avg_mat_per_task * num_tasks, 0)
    estimated_total_cost = estimated_labor_cost + estimated_material_cost

    # ── 4. Оценка рисков ───────────────────────────────────────────────
    risk_score = 0
    risk_factors = []

    if not is_feasible:
        risk_score += 3
        risk_factors.append(f"Дедлайн нереалистичен: нужно ≈{int(estimated_project_days)} дн., дано {deadline_days} дн.")
    elif deadline_days and feasibility_gap < estimated_project_days * 0.15:
        risk_score += 1
        risk_factors.append("Временной буфер менее 15% — риск срыва при задержках.")

    if num_tasks > 20:
        risk_score += 1
        risk_factors.append(f"Большое количество задач ({num_tasks}) увеличивает операционную сложность.")
    if team_size < 2 and num_tasks > 5:
        risk_score += 2
        risk_factors.append("Один исполнитель на крупный проект — критическая зависимость от человека.")
    if priority == "high":
        risk_score += 1
        risk_factors.append("Высокий приоритет предполагает жёсткий контроль качества.")
    if num_material_types > 10:
        risk_score += 1
        risk_factors.append("Большое разнообразие материалов — риски логистики и поставок.")

    if risk_score == 0:
        risk_level, risk_color = "Низкий", "green"
    elif risk_score <= 2:
        risk_level, risk_color = "Средний", "orange"
    else:
        risk_level, risk_color = "Высокий", "red"

    # ── 5. ИИ-рекомендации ─────────────────────────────────────────────
    recommendations = []
    priority_label = {"high": "высокий", "medium": "средний", "low": "низкий"}.get(priority, "средний")

    desc_note = f" — {description[:80]}" if description else ""
    recommendations.append(
        f"Проект «{name or 'Новый проект'}»{desc_note} ({priority_label} приоритет, {num_tasks} задач) "
        f"займёт ориентировочно {int(estimated_project_days)} рабочих дней при команде из {effective_team} чел."
    )

    if not is_feasible:
        need_team = int(np.ceil((num_tasks * avg_task_duration) / deadline_days)) if deadline_days else effective_team
        recommendations.append(
            f"Для укладки в дедлайн ({deadline_days} дн.) потребуется не менее {need_team} сотрудников."
        )
    elif deadline_days:
        recommendations.append(
            f"Дедлайн выполним с запасом {int(feasibility_gap)} дн. — рекомендуется оставить буфер для ревью и тестирования."
        )

    if team_size < 3:
        recommendations.append("Рекомендуется команда от 3 человек для резервирования ключевых ролей.")

    if estimated_total_cost > 0:
        recommendations.append(
            f"Ориентировочный бюджет: {int(estimated_total_cost):,} ₸ "
            f"(труд: {int(estimated_labor_cost):,} ₸ + материалы: {int(estimated_material_cost):,} ₸)."
            .replace(",", " ")
        )

    if risk_level == "Высокий":
        recommendations.append("Высокий уровень риска — рекомендуется детальный план-управление рисками до старта.")

    # ── 6. Менеджер ────────────────────────────────────────────────────
    manager_info = None
    if manager_id:
        mgr = db.query(Employee).filter(Employee.employee_id == manager_id).first()
        if mgr:
            active_mgr = db.query(Task).filter(
                Task.employee_id == manager_id,
                Task.status.in_([TaskStatus.new, TaskStatus.in_progress, TaskStatus.review]),
            ).count()
            manager_info = {
                "employee_id": mgr.employee_id,
                "full_name": mgr.full_name,
                "position": mgr.position,
                "rating": float(mgr.rating) if mgr.rating else 5.0,
                "active_tasks": active_mgr,
            }
            if active_mgr >= 5:
                recommendations.append(
                    f"Ответственный {mgr.full_name} уже ведёт {active_mgr} активных задач — "
                    "возможна перегрузка. Рассмотрите делегирование."
                )

    # ── 7. Контрольные точки ───────────────────────────────────────────
    milestones = []
    today = date.today()
    if estimated_project_days > 0:
        milestones = [
            {"label": "Старт", "day": 0, "date": today.isoformat(), "icon": "🚀"},
            {"label": "Дизайн и планирование (25%)", "day": round(estimated_project_days * 0.25),
             "date": (today + timedelta(days=round(estimated_project_days * 0.25))).isoformat(), "icon": "📐"},
            {"label": "Разработка (50%)", "day": round(estimated_project_days * 0.5),
             "date": (today + timedelta(days=round(estimated_project_days * 0.5))).isoformat(), "icon": "⚙️"},
            {"label": "Тестирование (75%)", "day": round(estimated_project_days * 0.75),
             "date": (today + timedelta(days=round(estimated_project_days * 0.75))).isoformat(), "icon": "🧪"},
            {"label": "Сдача проекта (100%)", "day": int(estimated_project_days),
             "date": predicted_end.isoformat(), "icon": "✅"},
        ]

    # ── 8. Доход и рентабельность ──────────────────────────────────────
    MARKUP = 0.30  # рекомендуемая наценка 30%
    recommended_price = round(estimated_total_cost * (1 + MARKUP), 0)

    if contract_value and contract_value > 0:
        profit = contract_value - estimated_total_cost
        margin_pct = round(profit / contract_value * 100, 1) if contract_value else 0.0
        roi_pct = round(profit / estimated_total_cost * 100, 1) if estimated_total_cost else 0.0
        revenue_note = (
            f"Контракт {int(contract_value):,} ₸ — прибыль {int(profit):,} ₸ "
            f"(маржа {margin_pct}%, ROI {roi_pct}%)."
            .replace(",", " ")
        )
        if profit < 0:
            recommendations.append(
                f"⚠ Контракт убыточен: затраты превышают доход на {int(-profit):,} ₸. "
                "Пересмотрите стоимость или сократите объём работ.".replace(",", " ")
            )
        elif margin_pct < 10:
            recommendations.append(
                f"Маржа всего {margin_pct}% — очень низкая. Рекомендуемая минимальная цена: "
                f"{int(recommended_price):,} ₸.".replace(",", " ")
            )
        else:
            recommendations.append(revenue_note)
    else:
        profit = recommended_price - estimated_total_cost
        margin_pct = round(MARKUP / (1 + MARKUP) * 100, 1)
        roi_pct = round(MARKUP * 100, 1)
        recommendations.append(
            f"Рекомендуемая цена контракта: {int(recommended_price):,} ₸ "
            f"(наценка {int(MARKUP*100)}%, прибыль ≈ {int(profit):,} ₸).".replace(",", " ")
        )

    return {
        "name": name or "Гипотетический проект",
        "priority": priority,
        "num_tasks": num_tasks,
        "team_size": effective_team,
        "estimated_task_duration_days": avg_task_duration,
        "estimated_project_days": int(estimated_project_days),
        "predicted_end_date": predicted_end.isoformat(),
        "deadline_date": deadline_date.isoformat() if deadline_date else None,
        "is_feasible": is_feasible,
        "feasibility_gap_days": int(feasibility_gap) if feasibility_gap is not None else None,
        "estimated_labor_cost": int(estimated_labor_cost),
        "estimated_material_cost": int(estimated_material_cost),
        "estimated_total_cost": int(estimated_total_cost),
        "contract_value": int(contract_value) if contract_value else None,
        "recommended_price": int(recommended_price),
        "profit": int(profit),
        "margin_pct": margin_pct,
        "roi_pct": roi_pct,
        "risk_level": risk_level,
        "risk_color": risk_color,
        "risk_factors": risk_factors,
        "recommendations": recommendations,
        "recommended_team": top_employees,
        "manager": manager_info,
        "milestones": milestones,
        "data_quality": "historical" if len(X) >= 3 else "estimated",
        "historical_tasks_count": len(X),
    }


def generate_project_report(db: Session, project_id: int) -> Optional[dict]:
    """Полный структурированный AI-отчёт по существующему проекту."""
    from datetime import date, timedelta
    from app.models.project import Project
    from app.models.employee import Employee

    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        return None

    tasks = project.tasks
    total = len(tasks)
    if total == 0:
        return {
            "project_name": project.name,
            "total_tasks": 0, "completed_tasks": 0, "avg_progress": 0.0,
            "predicted_end_date": None, "is_delayed": False,
            "delayed_tasks": [], "unassigned_tasks": [],
            "overloaded_employees": [], "recommendations": [],
            "task_breakdown": [], "team_load": [], "milestones": [],
            "report": f"Проект «{project.name}» не содержит задач.",
        }

    completed = [t for t in tasks if t.status == TaskStatus.completed]
    in_progress = [t for t in tasks if t.status == TaskStatus.in_progress]
    on_review = [t for t in tasks if t.status == TaskStatus.review]
    new_tasks = [t for t in tasks if t.status == TaskStatus.new]
    remaining = [t for t in tasks if t.status != TaskStatus.completed]

    avg_progress = sum(t.progress_percent for t in tasks) / total

    X, y_days, _ = _completed_tasks_features(db)
    avg_duration = round(np.mean(y_days), 1) if y_days else 7.0

    estimated_days = len(remaining) * avg_duration
    predicted_end = date.today() + timedelta(days=int(estimated_days))
    is_delayed = bool(project.date_end and predicted_end > project.date_end)

    today_d = date.today()
    delayed_tasks = [
        {
            "task_id": t.task_id,
            "name": t.name,
            "status": t.status.value,
            "days_overdue": (today_d - t.date_end).days,
            "assignee": t.assignee.full_name if t.assignee else None,
        }
        for t in in_progress + on_review
        if t.date_end and t.date_end < today_d
    ]
    unassigned_tasks = [
        {"task_id": t.task_id, "name": t.name, "priority": t.priority.value, "status": t.status.value}
        for t in remaining if not t.employee_id
    ]

    # Нагрузка команды
    emp_loads: dict[int, dict] = {}
    for t in tasks:
        if t.employee_id:
            if t.employee_id not in emp_loads:
                emp = db.query(Employee).filter(Employee.employee_id == t.employee_id).first()
                emp_loads[t.employee_id] = {
                    "employee_id": t.employee_id,
                    "full_name": emp.full_name if emp else "?",
                    "total_tasks": 0, "completed": 0, "active": 0,
                    "rating": float(emp.rating) if emp and emp.rating else 0.0,
                }
            emp_loads[t.employee_id]["total_tasks"] += 1
            if t.status == TaskStatus.completed:
                emp_loads[t.employee_id]["completed"] += 1
            elif t.status in (TaskStatus.new, TaskStatus.in_progress, TaskStatus.review):
                emp_loads[t.employee_id]["active"] += 1

    team_load = sorted(emp_loads.values(), key=lambda x: x["active"], reverse=True)
    overloaded = [e for e in team_load if e["active"] >= 3]

    # Контрольные точки по датам задач
    if project.date_start and project.date_end:
        total_days = (project.date_end - project.date_start).days or 1
        elapsed = (today_d - project.date_start).days
        ideal_progress = min(100.0, round(elapsed / total_days * 100, 1))
    else:
        ideal_progress = None

    # ИИ-рекомендации
    recommendations = []
    if is_delayed:
        delta = (predicted_end - project.date_end).days
        recommendations.append({
            "type": "danger",
            "text": f"Прогнозируется задержка на {delta} дн. Пересмотрите план или добавьте ресурсы."
        })
    if unassigned_tasks:
        recommendations.append({
            "type": "warning",
            "text": f"{len(unassigned_tasks)} задач без исполнителя — риск простоя. Назначьте ответственных."
        })
    if overloaded:
        names = ", ".join(e["full_name"].split()[0] for e in overloaded[:3])
        recommendations.append({
            "type": "warning",
            "text": f"Перегруженные сотрудники: {names}. Рассмотрите перераспределение задач."
        })
    if delayed_tasks:
        recommendations.append({
            "type": "danger",
            "text": f"{len(delayed_tasks)} задач просрочено. Проведите оперативное совещание с командой."
        })
    if len(on_review) > len(in_progress) + 1:
        recommendations.append({
            "type": "info",
            "text": "Очередь на проверке больше, чем задач в работе — ускорьте ревью или добавьте рецензентов."
        })
    if avg_progress < 25 and len(remaining) > total * 0.8:
        recommendations.append({
            "type": "warning",
            "text": "Общий прогресс ниже 25% при большом числе задач. Рекомендуется командная планёрка."
        })
    if not recommendations:
        recommendations.append({
            "type": "success",
            "text": "Проект идёт в штатном режиме. Продолжайте в том же темпе!"
        })

    task_breakdown = [
        {"status": "completed", "label": "Завершено", "count": len(completed), "color": "#16a34a"},
        {"status": "in_progress", "label": "В работе", "count": len(in_progress), "color": "#2563eb"},
        {"status": "review", "label": "На проверке", "count": len(on_review), "color": "#7c3aed"},
        {"status": "new", "label": "Новые", "count": len(new_tasks), "color": "#6b7280"},
    ]

    # Текстовый отчёт (совместимость с GanttPage)
    icon = "🔴" if is_delayed else ("🟡" if remaining else "🟢")
    state = "ЗАДЕРЖКА" if is_delayed else ("В ПРОЦЕССЕ" if remaining else "ЗАВЕРШЁН")
    lines = [
        "📊 АНАЛИТИЧЕСКИЙ ОТЧЁТ ИИ",
        f"Проект: {project.name}",
        "═" * 44, "",
        f"📌 СТАТУС: {icon} {state}",
        f"📅 Дата отчёта: {today_d.strftime('%d.%m.%Y')}", "",
        "📈 ПРОГРЕСС ЗАДАЧ", "─" * 22,
        f"  Всего задач:        {total}",
        f"  ✅ Завершено:       {len(completed)} ({round(len(completed)/total*100)}%)",
        f"  🔄 В работе:        {len(in_progress)}",
        f"  🔍 На проверке:     {len(on_review)}",
        f"  📋 Новые:           {len(new_tasks)}",
        f"  Средний прогресс:   {round(avg_progress)}%", "",
        "📅 ПРОГНОЗ ЗАВЕРШЕНИЯ", "─" * 22,
        f"  Ср. время задачи:   {avg_duration} дн.",
        f"  Оставшихся задач:   {len(remaining)}",
        f"  Прогноз даты:       {predicted_end.strftime('%d.%m.%Y')}",
    ]
    if project.date_end:
        lines.append(f"  Плановая дата:      {project.date_end.strftime('%d.%m.%Y')}")
        if is_delayed:
            lines.append(f"  ⚠️  Задержка:        +{(predicted_end - project.date_end).days} дн.")
        else:
            lines.append(f"  ✅ Запас:           {(project.date_end - predicted_end).days} дн.")
    if recommendations:
        lines += ["", "💡 РЕКОМЕНДАЦИИ ИИ", "─" * 22]
        for i, r in enumerate(recommendations, 1):
            lines.append(f"  {i}. {r['text']}")

    return {
        "project_id": project.project_id,
        "project_name": project.name,
        "status": project.status.value,
        "date_start": project.date_start.isoformat() if project.date_start else None,
        "date_end": project.date_end.isoformat() if project.date_end else None,
        "total_tasks": total,
        "completed_tasks": len(completed),
        "in_progress_tasks": len(in_progress),
        "review_tasks": len(on_review),
        "new_tasks_count": len(new_tasks),
        "avg_progress": round(avg_progress, 1),
        "ideal_progress": ideal_progress,
        "estimated_remaining_days": int(estimated_days),
        "avg_task_duration": avg_duration,
        "predicted_end_date": predicted_end.isoformat(),
        "is_delayed": is_delayed,
        "delay_days": max(0, (predicted_end - project.date_end).days) if project.date_end and is_delayed else 0,
        "task_breakdown": task_breakdown,
        "delayed_tasks": delayed_tasks,
        "unassigned_tasks": unassigned_tasks,
        "team_load": team_load,
        "overloaded_count": len(overloaded),
        "recommendations": recommendations,
        "report": "\n".join(lines),
    }
