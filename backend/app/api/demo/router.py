"""HTTP routes for demo."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api import deps
from app.services.demo import DemoService

router = APIRouter(tags=["demo"])
Provider = Annotated[DemoService, Depends(deps.demo)]


@router.post("/demo/reset", summary="Восстановить демо-данные", response_model=None, status_code=204)
def reset(
    service: Provider,
) -> None:
    """Restore the demonstration catalog and ledger."""
    service.reset()
