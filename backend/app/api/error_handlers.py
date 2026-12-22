"""Request correlation and localized API errors."""

import logging
import re
from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.base import RequestResponseEndpoint

from app.core.enums import ErrorCode
from app.core.exceptions import AppError
from app.core.logging import request_id_var


def error(status: int, code: str, message: str, details: list[dict[str, str]] | None = None) -> JSONResponse:
    """Serialize a failure using the public error envelope."""
    return JSONResponse({"error": {"code": code, "message": message, "details": details or []}}, status_code=status)


def register(app: FastAPI) -> None:
    """Attach request tracing and error translation to this application."""

    @app.middleware("http")
    async def trace(request: Request, call_next: RequestResponseEndpoint) -> Response:
        """Propagate the request identifier through logs and response headers."""
        request_id = request.headers.get("X-Request-ID", "")
        if not re.fullmatch(r"[A-Za-z0-9-]{1,64}", request_id):
            request_id = uuid4().hex
        token = request_id_var.set(request_id)
        try:
            response = await call_next(request)
            response.headers["X-Request-ID"] = request_id_var.get()
            return response
        finally:
            request_id_var.reset(token)

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException) -> JSONResponse:
        """Map a service error to its public status and code."""
        if isinstance(exc.detail, AppError):
            return error(exc.status_code, exc.detail.code, exc.detail.message)
        return error(exc.status_code, "HTTP_ERROR", "Запрос не выполнен")

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, exc: RequestValidationError) -> JSONResponse:
        """Return one localized detail for each invalid input field."""
        messages = {
            "missing": "Обязательное поле",
            "greater_than": "Укажите положительное число",
            "greater_than_equal": "Укажите неотрицательное число",
            "int_type": "Укажите целое число",
            "decimal_max_places": "Допустимо до двух знаков после запятой",
            "enum": "Недопустимое значение",
        }
        details = [
            {"field": str(item["loc"][-1]), "message": messages.get(item["type"], "Некорректное значение")}
            for item in exc.errors()
        ]
        return error(422, ErrorCode.VALIDATION_ERROR, f"Проверьте значение поля {details[0]['field']}", details)

    @app.exception_handler(Exception)
    async def failure(request: Request, exc: Exception) -> JSONResponse:
        """Log unexpected errors without exposing server internals."""
        logging.getLogger("app.api").exception("Unhandled error", exc_info=exc)
        return error(500, ErrorCode.INTERNAL_ERROR, "Внутренняя ошибка сервера")
