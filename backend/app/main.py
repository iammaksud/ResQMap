"""FastAPI application entry point for the ResQMap backend."""

import logging
from app.routers import auth, users, admin_users, categories, resources, admin_resources, hazard_categories, hazards, report_updates, verifications, admin_hazards, admin_dashboard
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from python_multipart.exceptions import MultipartParseError

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from app.database.session import engine
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.upload_limits import HazardBodyLimit
from app.core.exceptions import register_exception_handlers

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.DEBUG if settings.app_debug else logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
)
logger = logging.getLogger("resqmap")

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title=settings.app_name,
    version="0.5.0",
    description="Backend API for ResQMap — Emergency Resource & Hazard Mapping Platform.",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
app.add_middleware(HazardBodyLimit)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Exception handlers
# ---------------------------------------------------------------------------
register_exception_handlers(app)

for router in (auth.router, users.router, admin_users.router, categories.router, resources.router, admin_resources.router, hazard_categories.router, hazards.router, report_updates.router, verifications.router, admin_hazards.router, admin_dashboard.router):
    app.include_router(router)


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return JSONResponse(status_code=422, content={"detail": [{"loc": e["loc"], "msg": e["msg"]} for e in exc.errors()]})


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/api/health", tags=["system"], summary="Health check")
async def health_check() -> dict[str, str]:
    """Return ``200 OK`` if the server is running.

    This endpoint does **not** touch the database. It is suitable for
    uptime monitoring and load-balancer checks.
    """
    return {"status": "ok", "service": settings.app_name}


@app.get("/", tags=["system"], summary="Root")
async def root() -> dict[str, str]:
    """Redirect curious visitors to the API docs."""
    return {"message": "ResQMap API", "docs": "/docs"}


logger.info("ResQMap FastAPI app initialised — env: %s", settings.app_env)


@app.get("/api/ready", tags=["system"])
def readiness() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(503, "Database unavailable") from None
    return {"status": "ready"}


@app.exception_handler(MultipartParseError)
async def invalid_multipart(request, exc):
    return JSONResponse(status_code=400, content={"detail": "Malformed multipart body"})


@app.exception_handler(SQLAlchemyError)
async def database_error(request, exc):
    logger.error("Database operation failed: %s", type(exc).__name__)
    return JSONResponse(status_code=503, content={"detail": "Database operation failed"})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=settings.app_host, port=settings.app_port)

