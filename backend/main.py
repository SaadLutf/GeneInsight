"""
main.py — FastAPI application entry point.

Responsibilities:
  - Create app instance and configure CORS
  - Auto-create DB tables on startup
  - Mount all routers
"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers import analyze, ncbi, compare, protein


# ---------------------------------------------------------------------------
# Lifespan: create tables before accepting requests
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup tasks (table creation) then yield control to the server."""
    Base.metadata.create_all(bind=engine)
    yield
    # Nothing special needed on shutdown for a synchronous monolith


# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Bioinformatics AI API",
    description="Submit genetic sequences, get biological stats and AI explanations.",
    version="0.1.0",
    lifespan=lifespan,
)


# ---------------------------------------------------------------------------
# CORS — allow specific origins defined in env, fallback to localhost
# ---------------------------------------------------------------------------

allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000")
allowed_origins = [origin.strip() for origin in allowed_origins_str.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(analyze.router)
app.include_router(ncbi.router)
app.include_router(compare.router)
app.include_router(protein.router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
