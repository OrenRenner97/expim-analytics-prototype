"""Service transaction binding, timing and domain error translation."""

from collections.abc import Callable
from contextlib import AbstractContextManager
from functools import wraps
from time import monotonic
from typing import Concatenate

from fastapi import HTTPException

from app.core.base import Loggable
from app.core.exceptions import BusinessError, ConflictError, NotFoundError


class Service[T](Loggable):
    """Coordinate  operations within a request transaction."""

    def __init__(self, logic: T, transaction: Callable[[bool], AbstractContextManager[None]]) -> None:
        self.logic = logic
        self.transaction = transaction


def handle_business_errors[S: Loggable, **P, R](
    method: Callable[Concatenate[S, P], R],
) -> Callable[Concatenate[S, P], R]:
    """Translate domain errors after leaving the transaction."""

    @wraps(method)
    def wrapped(self: S, /, *args: P.args, **kwargs: P.kwargs) -> R:
        """Measure duration and map business failures to HTTP errors."""
        started = monotonic()
        try:
            return method(self, *args, **kwargs)
        except BusinessError as exc:
            status = 404 if isinstance(exc, NotFoundError) else 409 if isinstance(exc, ConflictError) else 422
            raise HTTPException(status, detail=exc) from exc
        finally:
            self._log.info("%s duration_ms=%.2f", method.__qualname__, (monotonic() - started) * 1000)

    return wrapped
