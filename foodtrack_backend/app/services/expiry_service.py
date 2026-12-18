from datetime import date
from app.models.food_item import FoodItem


def calculate_remaining_days(expiry_date: date) -> int:
    today = date.today()
    return (expiry_date - today).days


def get_expiry_message(remaining_days: int) -> str:
    if remaining_days < 0:
        days_ago = abs(remaining_days)
        unit = "day" if days_ago == 1 else "days"
        return f"Expired {days_ago} {unit} ago."
    if remaining_days == 0:
        return "Expires today!"
    unit = "day" if remaining_days == 1 else "days"
    return f"{remaining_days} {unit} left until expiry."


def attach_expiry_info(db_item: FoodItem) -> dict:
    remaining_days = calculate_remaining_days(db_item.expiry_date)
    return {
        "id": db_item.id,
        "food_name": db_item.food_name,
        "brand": db_item.brand,
        "category": db_item.category,
        "food_type": db_item.food_type,
        "quantity": db_item.quantity,
        "quantity_unit": db_item.quantity_unit,
        "expiry_date": db_item.expiry_date,
        "created_at": db_item.created_at,
        "updated_at": db_item.updated_at,
        "remaining_days": remaining_days,
        "expiry_message": get_expiry_message(remaining_days),
    }