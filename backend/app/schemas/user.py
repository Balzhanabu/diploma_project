from pydantic import BaseModel
from typing import Optional
from app.models.user import UserRole


class UserRegister(BaseModel):
    login: str
    password: str


class UserRoleAssign(BaseModel):
    role: UserRole


class UserOut(BaseModel):
    user_id: int
    login: str
    role: Optional[UserRole]
    full_name: Optional[str] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str
