"""FastAPI application entry point.

Step 1 scope: a minimal app with a health check. The engine-backed analysis
endpoints are added in later steps.
"""

import shutil
from contextlib import asynccontextmanager

from fastapi import FastAPI

from .config import get_settings
from .db import get_database
from .engine import get_engine_service
from .routers import coach as coach_router
from .routers import engine as engine_router
from .routers import games as games_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize the SQLite schema up front. The engine process still launches
    # lazily on first analysis.
    get_database()
    yield
    # On shutdown, terminate the engine (if used) and close the database.
    get_engine_service().close()
    get_database().close()


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)
app.include_router(engine_router.router)
app.include_router(games_router.router)
app.include_router(coach_router.router)


@app.get("/")
def root() -> dict:
    """Basic service info and useful links."""
    return {
        "service": settings.app_name,
        "version": settings.version,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health() -> dict:
    """Liveness check.

    Also reports whether the configured Stockfish binary is resolvable, so the
    caller can tell early if the engine is missing. This does NOT launch the
    engine — it only checks the path — so it stays fast and dependency-free.
    """
    stockfish_found = shutil.which(settings.stockfish_path) is not None
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.version,
        "stockfish_path": settings.stockfish_path,
        "stockfish_found": stockfish_found,
    }
