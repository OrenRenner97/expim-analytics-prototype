"""HTTP routes for sales."""

from typing import Annotated

from fastapi import APIRouter, Depends, Path

from app.api import deps
from app.api import schemas as s
from app.services import records
from app.services.sales import SalesService

router = APIRouter(tags=["sales"])
Provider = Annotated[SalesService, Depends(deps.sales)]


@router.get("/sales/{sale_id}", summary="Детализация продажи", response_model=s.DetailOut, status_code=200)
def detail(service: Provider, sale_id: Annotated[int, Path(gt=0, le=9223372036854775807)]) -> records.Detail:
    """Trace one sale to its purchase lots and individual charges."""
    return service.detail(sale_id)


@router.post("/sales", summary="Добавить продажу", response_model=s.DetailOut, status_code=201)
def sell(service: Provider, body: s.SaleRequest) -> records.Detail:
    """Record a sale and its attributable expenses."""
    return service.sell(body.record())


@router.delete("/sales/{sale_id}", summary="Удалить продажу", response_model=None, status_code=204)
def remove_sale(service: Provider, sale_id: Annotated[int, Path(gt=0, le=9223372036854775807)]) -> None:
    """Delete a sale and its dependent expenses and allocations."""
    service.remove_sale(sale_id)
