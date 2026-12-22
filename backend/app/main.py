"""FastAPI lifecycle, routing and availability probes."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Response
from starlette.concurrency import run_in_threadpool

from app.api import deps, error_handlers
from app.api.router import router
from app.api.schemas import StatusOut
from app.core.config import get_settings
from app.core.logging import configure_logging


def create_app() -> FastAPI:
    """Create the API with lifecycle hooks and health probes."""
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        """Configure logging and initialize the optional demonstration dataset."""
        configure_logging(settings.log_level)
        if settings.seed_on_empty:
            await run_in_threadpool(deps.seed, settings)
        yield

    application = FastAPI(title="EXPIM", lifespan=lifespan)
    error_handlers.register(application)
    application.include_router(router)

    @application.get("/health", summary="Проверка процесса", response_model=StatusOut)
    def health() -> StatusOut:
        """Report whether the API process is running."""
        return StatusOut(status="ok")

    @application.get(
        "/ready", summary="Проверка БД", response_model=StatusOut, responses={503: {"description": "БД не готова"}}
    )
    def readiness(response: Response, available: Annotated[bool, Depends(deps.ready)]) -> StatusOut:
        """Return HTTP 503 until the database reaches the migration head."""
        if not available:
            response.status_code = 503
        return StatusOut(status="ok" if available else "unavailable")

    return application


app = create_app()
