from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.core.db import Base, engine
from app.models.food_item import FoodItem  # noqa: F401
from app.routers import food_items
from .auth import authenticate_user, create_access_token, get_current_user

Base.metadata.create_all(bind=engine)

app = FastAPI(title="FoodTrack API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginRequest(BaseModel):
    username: str
    password: str


@app.post("/login")
def login(body: LoginRequest):
    username = body.username.strip()
    if not authenticate_user(username, body.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="You are unauthorized to login",
        )
    token = create_access_token(username)
    return {
        "access_token": token,
        "token_type": "bearer",
        "username": username,
    }


# Protect every route inside /food-items with JWT authentication
app.include_router(
    food_items.router,
    dependencies=[Depends(get_current_user)],
)


@app.get("/")
def read_root():
    return {"message": "FoodTrack API is running!"}