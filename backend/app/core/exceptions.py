"""Exception hierarchy: each layer raises its own disjoint type and translates lower ones with ``from exc``."""

from app.core.enums import ErrorCode


class AppError(Exception):
    """Base for all application errors."""

    def __init__(self, message: str = "", code: ErrorCode = ErrorCode.INTERNAL_ERROR) -> None:
        super().__init__(message)
        self.message = message
        self.code = code


# Connectors -----------------------------------------------------------------
class ConnectorError(AppError):
    """Raw IO failure (database, filesystem, HTTP)."""


class DatabaseError(ConnectorError):
    """Database is unavailable or a statement failed at driver level."""


class ExternalServiceError(ConnectorError):
    """Marketplace API (or its mock) failed."""


# Adapters -------------------------------------------------------------------
class AdapterError(AppError):
    """Data access failure."""


class EntityNotFoundError(AdapterError):
    """Requested row does not exist."""


class DuplicateEntityError(AdapterError):
    """Unique constraint violated."""


# Business -------------------------------------------------------------------
class BusinessError(AppError):
    """Domain rule violated; mapped to an HTTP 4xx by the service layer."""


class NotFoundError(BusinessError):
    """Domain entity not found (HTTP 404)."""


class ValidationError(BusinessError):
    """Input violates a domain rule (HTTP 422)."""


class InsufficientStockError(ValidationError):
    """A sale needs more units than FIFO lots available on its date (HTTP 422)."""

    def __init__(self, message: str) -> None:
        super().__init__(message, ErrorCode.INSUFFICIENT_STOCK)


class ConflictError(BusinessError):
    """Operation conflicts with existing state (HTTP 409)."""
