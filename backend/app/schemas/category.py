from datetime import datetime
from pydantic import BaseModel, ConfigDict


class CategoryView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category_id: int
    slug: str
    category_name: str
    marker_icon: str
    created_at: datetime
    updated_at: datetime
