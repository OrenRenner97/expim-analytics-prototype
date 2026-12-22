"""HTTP routes for integrations."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api import deps
from app.api.schemas import SyncOut
from app.core.enums import MarketplaceCode
from app.services import records
from app.services.integrations import IntegrationsService

router = APIRouter(tags=["integrations"])


@router.post("/integrations/{code}/sync", summary="Импорт продаж площадки", response_model=SyncOut)
def sync(code: MarketplaceCode, service: Annotated[IntegrationsService, Depends(deps.integrations)]) -> records.Sync:
    """Import sales and replay FIFO when any financial fact changes."""
    return service.sync(code)
