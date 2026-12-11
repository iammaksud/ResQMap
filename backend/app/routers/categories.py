from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.category import CategoryView
from app.services.category_service import categories, category

router = APIRouter(prefix="/api/resource-categories", tags=["resource categories"])


@router.get("", response_model=list[CategoryView])
def list_categories(db: Session = Depends(get_db)):
    return categories(db)


@router.get("/{category_id}", response_model=CategoryView)
def get_category(category_id: int = Path(gt=0), db: Session = Depends(get_db)):
    return category(db, category_id)
