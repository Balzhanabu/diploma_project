from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.core.dependencies import require_admin, get_current_user
from app.schemas.user import UserOut, UserRoleAssign

router = APIRouter(prefix="/users", tags=["Пользователи"])


@router.get("", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), _=Depends(require_admin)):
    return db.query(User).all()


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "user_id": current_user.user_id,
        "login": current_user.login,
        "role": current_user.role,
        "full_name": current_user.employee.full_name if current_user.employee else None,
    }


@router.patch("/{user_id}/role", response_model=UserOut)
def assign_role(user_id: int, data: UserRoleAssign, db: Session = Depends(get_db), _=Depends(require_admin)):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    user.role = data.role
    db.commit()
    db.refresh(user)
    return user
