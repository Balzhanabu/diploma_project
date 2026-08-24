from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.material import Material
from app.core.dependencies import require_admin, require_any
from app.schemas.material import MaterialCreate, MaterialUpdate, MaterialOut

router = APIRouter(prefix="/materials", tags=["Материалы"])


@router.post("", response_model=MaterialOut, status_code=201)
def create_material(data: MaterialCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    mat = Material(**data.model_dump())
    db.add(mat)
    db.commit()
    db.refresh(mat)
    return mat


@router.get("", response_model=list[MaterialOut])
def list_materials(db: Session = Depends(get_db), _=Depends(require_any)):
    return db.query(Material).all()


@router.get("/{material_id}", response_model=MaterialOut)
def get_material(material_id: int, db: Session = Depends(get_db), _=Depends(require_any)):
    mat = db.query(Material).filter(Material.material_id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Материал не найден")
    return mat


@router.patch("/{material_id}", response_model=MaterialOut)
def update_material(material_id: int, data: MaterialUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    mat = db.query(Material).filter(Material.material_id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Материал не найден")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(mat, field, value)
    db.commit()
    db.refresh(mat)
    return mat


@router.delete("/{material_id}", status_code=204)
def delete_material(material_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    mat = db.query(Material).filter(Material.material_id == material_id).first()
    if not mat:
        raise HTTPException(status_code=404, detail="Материал не найден")
    db.delete(mat)
    db.commit()
