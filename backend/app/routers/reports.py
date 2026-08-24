from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from app.database import get_db
from app.models.project import Project, ProjectStatus
from app.models.task import Task
from app.models.evaluation import TaskEvaluation
from app.models.employee import Employee
from app.core.dependencies import require_manager

router = APIRouter(prefix="/reports", tags=["Отчёты"])


@router.get("/project/{project_id}/excel")
def export_project_report(
    project_id: int,
    db: Session = Depends(get_db),
    _=Depends(require_manager),
):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")

    wb = Workbook()
    ws = wb.active
    ws.title = "Отчёт по проекту"

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(fill_type="solid", fgColor="1F4E79")
    center = Alignment(horizontal="center")

    ws.merge_cells("A1:G1")
    title_cell = ws["A1"]
    title_cell.value = f'Отчёт по проекту: {project.name}'
    title_cell.font = Font(bold=True, size=14)
    title_cell.alignment = center

    ws.append([])
    ws.append(["Статус", project.status.value, "", "Дата начала", str(project.date_start or "—"), "", "Дата окончания"])
    ws["G3"] = str(project.date_end or "—")

    ws.append([])
    headers = ["№", "Задача", "Исполнитель", "Приоритет", "Статус", "Прогресс (%)", "Оценка"]
    ws.append(headers)
    for col, header in enumerate(headers, start=1):
        cell = ws.cell(row=ws.max_row, column=col)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = center

    tasks = db.query(Task).filter(Task.project_id == project_id).all()
    for i, task in enumerate(tasks, start=1):
        assignee = "—"
        if task.employee_id:
            emp = db.query(Employee).filter(Employee.employee_id == task.employee_id).first()
            if emp:
                assignee = emp.full_name

        evaluation = db.query(TaskEvaluation).filter(TaskEvaluation.task_id == task.task_id).first()
        score = evaluation.score if evaluation else "—"

        ws.append([i, task.name, assignee, task.priority.value, task.status.value, task.progress_percent, score])

    ws.append([])
    ws.append(["Использованные материалы"])
    ws.cell(row=ws.max_row, column=1).font = Font(bold=True)
    mat_headers = ["Материал", "Модель", "Ед.изм.", "Всего использовано"]
    ws.append(mat_headers)
    for col, h in enumerate(mat_headers, 1):
        ws.cell(row=ws.max_row, column=col).font = Font(bold=True)

    material_totals: dict = {}
    for task in tasks:
        for tm in task.materials:
            key = tm.material_id
            if key not in material_totals:
                material_totals[key] = {"material": tm.material, "total": 0}
            material_totals[key]["total"] += tm.quantity_used

    for entry in material_totals.values():
        m = entry["material"]
        ws.append([m.name, m.model or "—", m.unit, entry["total"]])

    for col in ws.columns:
        col_letter = None
        for cell in col:
            if hasattr(cell, 'column_letter'):
                col_letter = cell.column_letter
                break
        if not col_letter:
            continue
        max_len = max((len(str(cell.value or "")) for cell in col if hasattr(cell, 'value')), default=10)
        ws.column_dimensions[col_letter].width = min(max_len + 4, 40)

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    filename = f"project_{project_id}_report.xlsx"
    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
