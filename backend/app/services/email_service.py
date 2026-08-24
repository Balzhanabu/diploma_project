import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)


async def send_email(to: str, subject: str, body_html: str) -> bool:
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("SMTP не настроен — письмо не отправлено: %s", subject)
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["From"] = settings.SMTP_USER
        msg["To"] = to
        msg["Subject"] = subject
        msg.attach(MIMEText(body_html, "html", "utf-8"))

        await aiosmtplib.send(
            msg,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            use_tls=True,
        )
        logger.info("Письмо отправлено на %s", to)
        return True
    except Exception as exc:
        logger.error("Ошибка отправки письма на %s: %s", to, exc)
        return False


async def notify_task_assigned(employee_email: str, employee_name: str, task_name: str, project_name: str):
    await send_email(
        to=employee_email,
        subject=f"[КТ] Вам назначена задача: {task_name}",
        body_html=f"""
        <p>Уважаемый(ая) <b>{employee_name}</b>,</p>
        <p>Вам назначена новая задача в системе управления проектами АО «Казахтелеком»:</p>
        <table style="border:1px solid #ddd;border-radius:6px;padding:12px;background:#f9fafb">
          <tr><td><b>Задача:</b></td><td>{task_name}</td></tr>
          <tr><td><b>Проект:</b></td><td>{project_name}</td></tr>
        </table>
        <p>Войдите в систему для просмотра деталей.</p>
        <p style="color:#888;font-size:12px">АО «Казахтелеком» — Система управления проектами</p>
        """,
    )


async def notify_request_reviewed(employee_email: str, employee_name: str,
                                   material_name: str, status: str, comment: str | None):
    status_ru = "одобрена" if status == "approved" else "отклонена"
    color = "#16a34a" if status == "approved" else "#dc2626"
    await send_email(
        to=employee_email,
        subject=f"[КТ] Заявка на материал {status_ru}",
        body_html=f"""
        <p>Уважаемый(ая) <b>{employee_name}</b>,</p>
        <p>Ваша заявка на материал <b>{material_name}</b> была
           <b style="color:{color}">{status_ru}</b>.</p>
        {"<p><b>Комментарий менеджера:</b> " + comment + "</p>" if comment else ""}
        <p style="color:#888;font-size:12px">АО «Казахтелеком» — Система управления проектами</p>
        """,
    )


async def notify_new_message(employee_email: str, employee_name: str,
                              sender_name: str, subject: str | None):
    await send_email(
        to=employee_email,
        subject=f"[КТ] Новое сообщение от {sender_name}",
        body_html=f"""
        <p>Уважаемый(ая) <b>{employee_name}</b>,</p>
        <p>Вы получили новое сообщение в системе:</p>
        <table style="border:1px solid #ddd;border-radius:6px;padding:12px;background:#f9fafb">
          <tr><td><b>От:</b></td><td>{sender_name}</td></tr>
          <tr><td><b>Тема:</b></td><td>{subject or "(без темы)"}</td></tr>
        </table>
        <p>Войдите в систему для прочтения.</p>
        <p style="color:#888;font-size:12px">АО «Казахтелеком» — Система управления проектами</p>
        """,
    )
