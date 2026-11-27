"""
backend/core/exceptions.py
─────────────────────────────────────────────────────────────────────────────
Sonikoma Base Exceptions & FastAPI Global Exception Handlers.
─────────────────────────────────────────────────────────────────────────────
"""

from fastapi import Request
from app.core.logging import logger
from app.core.responses import PrettyJSONResponse


class SonikomaException(Exception):
    """Base exception class for all Sonikoma backend errors."""
    def __init__(self, message: str, status_code: int = 400, code: str = "SONIKOMA_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


class ServiceException(SonikomaException):
    """Raised when an internal domain service operation fails."""
    def __init__(self, message: str, status_code: int = 500, code: str = "SERVICE_ERROR"):
        super().__init__(message, status_code=status_code, code=code)


class DomainException(SonikomaException):
    """Base class for domain-level exceptions."""
    def __init__(self, message: str, status_code: int = 400, code: str = "DOMAIN_ERROR"):
        super().__init__(message, status_code=status_code, code=code)


class ResourceNotFoundException(DomainException):
    """Raised when a requested domain resource is not found."""
    def __init__(self, message: str):
        super().__init__(message, status_code=404, code="RESOURCE_NOT_FOUND")


class ProcessingException(DomainException):
    """Raised when domain processing fails."""
    def __init__(self, message: str):
        super().__init__(message, status_code=500, code="PROCESSING_ERROR")


# ─────────────────────────────────────────────────────────────────────────────
# FASTAPI EXCEPTION HANDLERS
# ─────────────────────────────────────────────────────────────────────────────


async def global_exception_handler(request: Request, exc: Exception):
    """Fallback handler for unhandled server exceptions."""
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}")
    return PrettyJSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": str(exc),
            "path": str(request.url.path),
        },
    )
