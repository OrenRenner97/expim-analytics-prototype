"""HTTP routes for catalog."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api import deps
from app.api import schemas as s
from app.services import records
from app.services.catalog import CatalogService

router = APIRouter(tags=["catalog"])
Provider = Annotated[CatalogService, Depends(deps.catalog)]


@router.get("/products", summary="Товары", response_model=list[s.ProductOut], status_code=200)
def products(
    service: Provider,
) -> list[records.Product]:
    """List internal products with their external identifiers."""
    return service.products()


@router.get("/marketplaces", summary="Площадки", response_model=list[s.MarketplaceOut], status_code=200)
def markets(
    service: Provider,
) -> list[records.Marketplace]:
    """List the marketplaces available for recording sales."""
    return service.markets()
