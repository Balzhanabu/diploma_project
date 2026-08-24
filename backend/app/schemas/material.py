from pydantic import BaseModel
from typing import Optional


class MaterialCreate(BaseModel):
    name: str
    model: Optional[str] = None
    unit: str = "шт"
    characteristics: Optional[str] = None
    price: float = 0.0


class MaterialUpdate(BaseModel):
    name: Optional[str] = None
    model: Optional[str] = None
    unit: Optional[str] = None
    characteristics: Optional[str] = None
    price: Optional[float] = None


class MaterialOut(BaseModel):
    material_id: int
    name: str
    model: Optional[str]
    unit: str
    characteristics: Optional[str]
    price: Optional[float] = 0.0

    model_config = {"from_attributes": True}
