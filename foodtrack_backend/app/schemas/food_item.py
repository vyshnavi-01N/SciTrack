

from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class FoodItemBase(BaseModel):
    food_name: str = Field(..., min_length=1)
    brand: Optional[str] = None
    category: str = Field(..., min_length=1)
    food_type: str = Field(..., min_length=1)
    quantity: float = Field(..., gt=0)
    quantity_unit: str = Field(..., min_length=1)
    expiry_date: date


class FoodItemCreate(FoodItemBase):
    pass


class FoodItemUpdate(FoodItemBase):
    pass


class FoodItemResponse(FoodItemBase):
    id: int
    created_at: datetime
    updated_at: datetime
    remaining_days: Optional[int] = None
    expiry_message: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)