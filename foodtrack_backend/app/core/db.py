from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# 1. Path to our SQLite database file (telling SQLAlchemy which database type we are using )
DATABASE_URL = "sqlite:///./foodtrack.db"

# 2. The Engine: connects SQLAlchemy to the SQLite file
engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)
# 3. Session factory: creates a fresh database session everytime someone calls API
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
# 4. Base class: all our database table models will inherit from this
Base = declarative_base()


# 5. Dependency: gives a DB session to an endpoint, then closes it safely
def get_db():
    db = SessionLocal() #Opens a fresh database session.
    try:
        yield db  #Hands that session to our API endpoint so it can read/write data.
    finally:
        db.close()