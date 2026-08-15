"""FastAPI application entrypoint.

Serves:
  * REST API   → /api/v1/...
  * Uploads    → /uploads/...   (from app/uploads)
  * Frontend    → /              (static files from ../frontend)
"""
from __future__ import annotations

import asyncio
import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path

# Windows: psycopg async requires the selector (not Proactor) event loop.
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from fastapi import FastAPI  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse, RedirectResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402

from app.core.config import settings  # noqa: E402
from app.database.session import engine  # noqa: E402
from app.middleware.cors import setup_cors  # noqa: E402
from app.routers import (  # noqa: E402
    auth,
    categories,
    companies,
    dashboard,
    media,
    products,
    search,
)

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Verify the DB engine can connect at startup (fail fast in production).
    if settings.app_env == "production":
        async with engine.connect() as conn:
            await conn.execute(__import__("sqlalchemy").text("SELECT 1"))
    logger.info("%s started (env=%s)", settings.app_name, settings.app_env)
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description=(
        "Premium company & product directory — browse-only for visitors, "
        "company profiles with rich media for members."
    ),
    lifespan=lifespan,
    docs_url="/api/v1/docs",
    openapi_url="/api/v1/openapi.json",
)

setup_cors(app)

# ─── Routers ────────────────────────────────────────────────
api_prefix = settings.api_v1_prefix
app.include_router(auth.router, prefix=api_prefix)
app.include_router(companies.router, prefix=api_prefix)
app.include_router(products.router, prefix=api_prefix)
app.include_router(categories.router, prefix=api_prefix)
app.include_router(search.router, prefix=api_prefix)
app.include_router(media.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)


@app.get("/api", include_in_schema=False)
async def api_root() -> dict:
    return {
        "name": settings.app_name,
        "docs": f"{api_prefix}/docs",
        "health": f"{api_prefix}/health",
    }


@app.get(f"{api_prefix}/health", tags=["health"])
async def health() -> dict:
    return {"status": "ok", "service": settings.app_name}


# ─── Static mounts: uploads + frontend ─────────────────────
uploads_dir = Path(settings.upload_dir)
uploads_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

frontend_dir = Path(settings.frontend_dir)
if frontend_dir.exists():
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
else:
    logger.warning("Frontend directory not found: %s", frontend_dir)


@app.exception_handler(404)
async def not_found_handler(request, exc) -> JSONResponse | RedirectResponse:  # noqa: ANN001
    # API 404s stay JSON; all other paths get the pretty 404 page.
    if str(request.url.path).startswith(api_prefix) or str(request.url.path).startswith(
        "/uploads"
    ):
        return JSONResponse(status_code=404, content={"detail": "Not found."})
    return RedirectResponse("/404.html")