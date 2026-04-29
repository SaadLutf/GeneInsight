"""
database.py — SQLAlchemy engine, session factory, and declarative Base.
Falls back to SQLite if DATABASE_URL is not set in the environment.
"""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

load_dotenv()

DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./dev.db")

# psycopg2 needs no special args; for SQLite we add check_same_thread=False
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        echo=False,          # set True for SQL debug logging
    )
else:
    engine = create_engine(
        DATABASE_URL,
        echo=False,          # set True for SQL debug logging
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""
    pass


def get_db():
    """FastAPI dependency that yields a DB session and ensures it closes."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
