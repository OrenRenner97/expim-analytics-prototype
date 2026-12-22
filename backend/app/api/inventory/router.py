"""HTTP routes for inventory."""

from typing import Annotated

from fastapi import APIRouter, Depends, Path

from app.api import deps
from app.api import schemas as s
from app.services import records
from app.services.inventory import InventoryService

router = APIRouter(tags=["inventory"])
Provider = Annotated[InventoryService, Depends(deps.inventory)]


@router.get("/stock", summary="Остатки", response_model=list[s.StockOut], status_code=200)
def stock(service: Provider, period: Annotated[records.Period, Depends(deps.period)]) -> list[records.Stock]:
    """Return remaining lots and inventory value at the cutoff."""
    return service.stock(period)


@router.get("/purchases", summary="Поступления", response_model=list[s.PurchaseOut], status_code=200)
def purchases(service: Provider, period: Annotated[records.Period, Depends(deps.period)]) -> list[records.Purchase]:
    """List receipts with remaining quantities at the upper date bound."""
    return service.purchases(period)


@router.post("/purchases", summary="Добавить поступление", response_model=s.PurchaseOut, status_code=201)
def receive(service: Provider, body: s.PurchaseRequest) -> records.Purchase:
    """Record a purchase with its original date and unit cost."""
    return service.receive(body.record())


@router.delete("/purchases/{purchase_id}", summary="Удалить поступление", response_model=None, status_code=204)
def remove_lot(service: Provider, purchase_id: Annotated[int, Path(gt=0, le=9223372036854775807)]) -> None:
    """Delete an unused purchase from the ledger."""
    service.remove_lot(purchase_id)
