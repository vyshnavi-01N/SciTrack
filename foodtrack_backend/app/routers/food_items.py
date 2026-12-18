import re
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import date, timedelta

from app.core.db import get_db
from app.models.food_item import FoodItem
from app.schemas.food_item import FoodItemCreate, FoodItemUpdate, FoodItemResponse
from app.services.expiry_service import attach_expiry_info

router = APIRouter(prefix="/food-items", tags=["Food Items"])


def _parse_quantity(raw_qty: str):
    """Extract numeric quantity and unit from strings like '200 g' or '1 L'."""
    if not raw_qty:
        return 1, "packets"
    match = re.match(r"^\s*([\d.]+)\s*([a-zA-Z]+)?", raw_qty)
    if match:
        qty = float(match.group(1))
        if qty.is_integer():
            qty = int(qty)
        unit = (match.group(2) or "packets").lower()
        return qty, unit
    return 1, "packets"


def _guess_category(categories_text: str) -> str:
    text = (categories_text or "").lower()
    if any(k in text for k in ["milk", "dairy", "cheese", "butter", "yogurt", "curd", "paneer"]):
        return "Dairy Products"
    if any(k in text for k in ["bread", "bakery", "cake", "pastry", "bun"]):
        return "Bakery Products"
    if any(k in text for k in ["chocolate", "sweet", "candy", "dessert"]):
        return "Chocolates and Sweets"
    if any(k in text for k in ["biscuit", "cookie", "snack", "chip", "namkeen"]):
        return "Biscuits and Snacks"
    if any(k in text for k in ["rice", "grain", "wheat", "flour", "atta", "dal", "pasta"]):
        return "Rice and Grains"
    if any(k in text for k in ["beverage", "drink", "juice", "soda", "tea", "coffee"]):
        return "Beverages"
    if any(k in text for k in ["fish", "seafood", "shrimp", "tuna"]):
        return "Seafood"
    if any(k in text for k in ["meat", "chicken", "poultry", "mutton"]):
        return "Meat and Poultry"
    if any(k in text for k in ["fruit"]):
        return "Fruits"
    if any(k in text for k in ["spinach", "leafy"]):
        return "Leafy Vegetables"
    if any(k in text for k in ["vegetable"]):
        return "Vegetables"
    return "Other Packaged Foods"


def _guess_food_type(analysis_tags: list) -> str:
    tags = [t.lower() for t in (analysis_tags or [])]
    if "en:vegan" in tags:
        return "Vegan"
    if "en:vegetarian" in tags:
        return "Vegetarian"
    if "en:non-vegetarian" in tags:
        return "Non-Vegetarian"
    return "Not Specified"


@router.get("/barcode/{ean}")
def lookup_barcode(ean: str):
    clean_ean = ean.strip()
    if not clean_ean.isdigit() or len(clean_ean) not in (8, 12, 13, 14):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid EAN/UPC barcode (8 to 14 digits).",
        )

    url = f"https://world.openfoodfacts.org/api/v2/product/{clean_ean}.json"
    try:
        response = httpx.get(url, timeout=8.0, headers={"User-Agent": "SciTrack/1.0"})
    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Could not reach Open Food Facts. Please enter details manually.",
        )

    if response.status_code != 200:
        raise HTTPException(status_code=404, detail="Product not found for this barcode.")

    data = response.json()
    if data.get("status") != 1 or "product" not in data:
        raise HTTPException(status_code=404, detail="Product not found for this barcode.")

    product = data["product"]
    qty, unit = _parse_quantity(product.get("quantity", ""))

    return {
        "ean": clean_ean,
        "food_name": product.get("product_name") or product.get("generic_name") or "",
        "brand": (product.get("brands") or "").split(",")[0].strip() or "",
        "category": _guess_category(product.get("categories", "")),
        "food_type": _guess_food_type(product.get("ingredients_analysis_tags", [])),
        "quantity": qty,
        "quantity_unit": unit,
    }


@router.post("/", response_model=FoodItemResponse, status_code=status.HTTP_201_CREATED)
def create_food_item(item: FoodItemCreate, db: Session = Depends(get_db)):
    db_item = FoodItem(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return attach_expiry_info(db_item)


@router.get("/", response_model=list[FoodItemResponse])
def get_all_food_items(db: Session = Depends(get_db)):
    items = db.query(FoodItem).order_by(FoodItem.expiry_date.asc()).all()
    return [attach_expiry_info(item) for item in items]


@router.get("/expired", response_model=list[FoodItemResponse])
def get_expired_items(db: Session = Depends(get_db)):
    today = date.today()
    items = (
        db.query(FoodItem)
        .filter(FoodItem.expiry_date < today)
        .order_by(FoodItem.expiry_date.asc())
        .all()
    )
    return [attach_expiry_info(item) for item in items]


@router.get("/expiring-soon", response_model=list[FoodItemResponse])
def get_expiring_soon_items(db: Session = Depends(get_db)):
    today = date.today()
    soon = today + timedelta(days=3)
    items = (
        db.query(FoodItem)
        .filter(FoodItem.expiry_date >= today, FoodItem.expiry_date <= soon)
        .order_by(FoodItem.expiry_date.asc())
        .all()
    )
    return [attach_expiry_info(item) for item in items]


@router.get("/{item_id}", response_model=FoodItemResponse)
def get_food_item(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(FoodItem).filter(FoodItem.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Food item not found")
    return attach_expiry_info(db_item)


@router.put("/{item_id}", response_model=FoodItemResponse)
def update_food_item(item_id: int, item: FoodItemUpdate, db: Session = Depends(get_db)):
    db_item = db.query(FoodItem).filter(FoodItem.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Food item not found")
    for key, value in item.model_dump().items():
        setattr(db_item, key, value)
    db.commit()
    db.refresh(db_item)
    return attach_expiry_info(db_item)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_food_item(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(FoodItem).filter(FoodItem.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Food item not found")
    db.delete(db_item)
    db.commit()