"""Custom exception classes and FastAPI exception handlers."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class AppException(Exception):
    """Base exception for all application-specific errors."""

    def __init__(self, message: str, status_code: int = 400, detail: str | None = None):
        self.message = message
        self.status_code = status_code
        self.detail = detail
        super().__init__(message)


class NotFoundError(AppException):
    """Raised when a requested resource does not exist."""

    def __init__(self, message: str = "Resource not found", detail: str | None = None):
        super().__init__(message, status_code=404, detail=detail)


class ForbiddenError(AppException):
    """Raised when a user lacks permission for an action."""

    def __init__(self, message: str = "You do not have permission to do that", detail: str | None = None):
        super().__init__(message, status_code=403, detail=detail)


class ConflictError(AppException):
    """Raised when an action conflicts with existing data."""

    def __init__(self, message: str = "Conflict with existing data", detail: str | None = None):
        super().__init__(message, status_code=409, detail=detail)


def register_exception_handlers(app: FastAPI) -> None:
    """Register all exception handlers on the FastAPI app."""

    @app.exception_handler(AppException)
    async def handle_app_exception(_: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message, "extra": exc.detail} if exc.detail else {"detail": exc.message},
        )
