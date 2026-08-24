from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.material_request import MaterialRequest, RequestStatus
from app.models.employee import Employee
from app.models.material import Material
from app.models.user import User, UserRole
from app.core.dependencies import get_current_user, require_manager
from app.services import audit_service
from app.services.email_service import notify_request_reviewed
from app.services.storage_service import issue_to_employee
from app.schemas.material_request import RequestCreate, RequestReview, RequestOut

router = APIRouter(prefix="/material-requests", tags=["Заявки на материалы"])


def _get_emp(db, user):
    emp = db.query(Employee).filter(Employee.user_id == user.user_id).first()
    if not emp:
        raise HTTPException(404, "Профиль сотрудника не найден")
    return emp


@router.post("", response_model=RequestOut, status_code=201)
def create_request(
    data: RequestCreate,
    bg: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    emp = _get_emp(db, current_user)
    mat = db.query(Material).filter(Material.material_id == data.material_id).first()
    if not mat:
        raise HTTPException(404, "Материал не найден")

    req = MaterialRequest(
        employee_id=emp.employee_id,
        material_id=data.material_id,
        quantity=data.quantity,
        reason=data.reason,
        task_id=data.task_id,
    )
    db.add(req)
    audit_service.log(db, current_user.user_id, "CREATE", "material_request", None,
                      {"material": mat.name, "qty": data.quantity})
    db.commit()
    db.refresh(req)
    return req


@router.get("", response_model=list[RequestOut])
def list_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role in (UserRole.admin, UserRole.manager):
        return db.query(MaterialRequest).order_by(MaterialRequest.created_at.desc()).all()
    emp = _get_emp(db, current_user)
    return (
        db.query(MaterialRequest)
        .filter(MaterialRequest.employee_id == emp.employee_id)
        .order_by(MaterialRequest.created_at.desc())
        .all()
    )


@router.patch("/{request_id}/review", response_model=RequestOut)
def review_request(
    request_id: int,
    data: RequestReview,
    bg: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_manager),
):
    req = db.query(MaterialRequest).filter(MaterialRequest.request_id == request_id).first()
    if not req:
        raise HTTPException(404, "Заявка не найдена")
    if req.status != RequestStatus.pending:
        raise HTTPException(400, "Заявка уже рассмотрена")

    manager_emp = _get_emp(db, current_user)
    req.status = data.status
    req.manager_comment = data.comment
    req.reviewed_by = manager_emp.employee_id
    req.reviewed_at = datetime.now(timezone.utc)

    # При одобрении — сразу выдаём материал
    if data.status == RequestStatus.approved:
        try:
            issue_to_employee(db, req.employee_id, req.material_id, req.quantity)
            req.status = RequestStatus.issued
        except HTTPException as e:
            raise HTTPException(400, f"Нельзя выдать: {e.detail}")

    audit_service.log(db, current_user.user_id, f"REQUEST_{data.status.upper()}",
                      "material_request", request_id,
                      {"comment": data.comment})
    db.commit()
    db.refresh(req)

    # Email-уведомление заявителю
    emp = req.employee
    if emp and emp.email:
        bg.add_task(
            notify_request_reviewed,
            emp.email, emp.full_name,
            req.material.name, req.status.value, data.comment,
        )

    return req
