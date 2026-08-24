import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from app.database import get_db
from app.models.task import Task, TaskStatus
from app.models.project import Project
from app.models.employee import Employee
from app.core.dependencies import require_manager
import os

router = APIRouter(prefix="/acts", tags=["Акты выполненных работ"])

# Путь к шрифту с поддержкой кириллицы
_FONT_PATH = os.path.join(os.path.dirname(__file__), "..", "fonts", "DejaVuSans.ttf")
_FONT_BOLD_PATH = os.path.join(os.path.dirname(__file__), "..", "fonts", "DejaVuSans-Bold.ttf")
_FONT_REGISTERED = False


def _register_font():
    global _FONT_REGISTERED
    if _FONT_REGISTERED:
        return
    try:
        pdfmetrics.registerFont(TTFont("DejaVu", _FONT_PATH))
        pdfmetrics.registerFont(TTFont("DejaVu-Bold", _FONT_BOLD_PATH))
        _FONT_REGISTERED = True
    except Exception:
        pass  # Fallback на Helvetica без кириллицы


def _font(bold=False):
    if _FONT_REGISTERED:
        return "DejaVu-Bold" if bold else "DejaVu"
    return "Helvetica-Bold" if bold else "Helvetica"


@router.get("/task/{task_id}")
def act_for_task(task_id: int, db: Session = Depends(get_db), _=Depends(require_manager)):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(404, "Задача не найдена")
    if task.status != TaskStatus.completed:
        raise HTTPException(400, "Акт формируется только для завершённых задач")

    project = db.query(Project).filter(Project.project_id == task.project_id).first()
    assignee = db.query(Employee).filter(Employee.employee_id == task.employee_id).first() if task.employee_id else None

    _register_font()
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
                            leftMargin=2*cm, rightMargin=2*cm,
                            topMargin=2*cm, bottomMargin=2*cm)

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("title", fontName=_font(True), fontSize=14,
                                  alignment=TA_CENTER, spaceAfter=6)
    sub_style = ParagraphStyle("sub", fontName=_font(), fontSize=10,
                                alignment=TA_CENTER, spaceAfter=16, textColor=colors.grey)
    label_style = ParagraphStyle("label", fontName=_font(True), fontSize=10,
                                  spaceAfter=4)
    text_style = ParagraphStyle("text", fontName=_font(), fontSize=10,
                                 spaceAfter=10)

    story = []

    story.append(Paragraph("АО «Казахтелеком»", sub_style))
    story.append(Paragraph("АКТ ВЫПОЛНЕННЫХ РАБОТ", title_style))
    story.append(Paragraph(f"№ {task.task_id} от {task.date_end or '—'}", sub_style))
    story.append(Spacer(1, 0.5*cm))

    # Основная инфо
    info_data = [
        ["Проект:", project.name if project else "—"],
        ["Задача:", task.name],
        ["Исполнитель:", assignee.full_name if assignee else "—"],
        ["Должность:", assignee.position if assignee else "—"],
        ["Дата начала:", str(task.date_start) if task.date_start else "—"],
        ["Дата завершения:", str(task.date_end) if task.date_end else "—"],
        ["Прогресс:", f"{task.progress_percent}%"],
    ]
    info_table = Table(info_data, colWidths=[5*cm, 12*cm])
    info_table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (0, -1), _font(True)),
        ("FONTNAME", (1, 0), (1, -1), _font()),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.whitesmoke, colors.white]),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.lightgrey),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 0.5*cm))

    # Описание
    if task.description:
        story.append(Paragraph("Описание работ:", label_style))
        story.append(Paragraph(task.description, text_style))
        story.append(Spacer(1, 0.3*cm))

    # Использованные материалы
    if task.materials:
        story.append(Paragraph("Использованные материалы:", label_style))
        mat_data = [["Наименование", "Модель", "Ед.изм.", "Количество"]]
        for tm in task.materials:
            m = tm.material
            mat_data.append([
                m.name if m else "—",
                m.model if m else "—",
                m.unit if m else "—",
                str(tm.quantity_used),
            ])
        mat_table = Table(mat_data, colWidths=[7*cm, 4*cm, 2.5*cm, 3.5*cm])
        mat_table.setStyle(TableStyle([
            ("FONTNAME", (0, 0), (-1, 0), _font(True)),
            ("FONTNAME", (0, 1), (-1, -1), _font()),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4ff")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ("ALIGN", (3, 0), (3, -1), "CENTER"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(mat_table)
        story.append(Spacer(1, 0.5*cm))

    # Оценка (если есть)
    if task.evaluation:
        story.append(Paragraph("Оценка качества:", label_style))
        ev_data = [
            ["Оценка:", f"{task.evaluation.score} / 10"],
            ["Комментарий:", task.evaluation.comment or "—"],
        ]
        ev_table = Table(ev_data, colWidths=[5*cm, 12*cm])
        ev_table.setStyle(TableStyle([
            ("FONTNAME", (0, 0), (0, -1), _font(True)),
            ("FONTNAME", (1, 0), (1, -1), _font()),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(ev_table)
        story.append(Spacer(1, 1*cm))

    # Подписи
    sign_data = [
        ["Сдал:", "_________________________", "Принял:", "_________________________"],
        [assignee.full_name if assignee else "Исполнитель", "", "Руководитель", ""],
    ]
    sign_table = Table(sign_data, colWidths=[2*cm, 7*cm, 2.5*cm, 5.5*cm])
    sign_table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), _font()),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(sign_table)

    doc.build(story)
    buf.seek(0)
    filename = f"act_task_{task_id}.pdf"
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f'attachment; filename="{filename}"'})
