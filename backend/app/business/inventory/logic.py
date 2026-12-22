"""Domain rules for inventory."""

from collections import defaultdict

from app.adapters import records
from app.adapters.base import InventoryAdapter
from app.business.catalog import Catalog
from app.core.base import Loggable
from app.core.enums import ErrorCode
from app.core.exceptions import ConflictError, NotFoundError

from .fifo import FifoEngine


class Inventory(Loggable):
    """Maintain FIFO allocations and calculate stock at a cutoff."""

    def __init__(self, inventory: InventoryAdapter, catalog: Catalog, fifo: FifoEngine) -> None:
        self.inventory = inventory
        self.catalog = catalog
        self.fifo = fifo

    def rebuild(self) -> None:
        """Replace allocations only after a complete successful replay."""
        self.inventory.replace(self.fifo.allocate(self.inventory.movements(False), self.inventory.movements(True)))

    def purchases(self, period: records.Period) -> list[records.Purchase]:
        """List receipts with remaining quantities at the upper date bound."""
        return self.inventory.purchases(period)

    def purchase(self, purchase_id: int) -> records.Purchase:
        """Find a purchase by its identifier or raise a domain error."""
        for item in self.purchases(records.Period(None, None)):
            if item.id == purchase_id:
                return item
        raise NotFoundError("Поступление не найдено", ErrorCode.PURCHASE_NOT_FOUND)

    def receive(self, item: records.Receipt) -> records.Purchase:
        """Record a purchase with its original date and unit cost."""
        self.catalog.require(item.product_id)
        purchase_id = self.inventory.receive(item)
        self.rebuild()
        return self.purchase(purchase_id)

    def remove_lot(self, purchase_id: int) -> None:
        """Delete an unused purchase from the ledger."""
        item = self.purchase(purchase_id)
        if item.qty != item.remaining_qty:
            self._log.warning("Attempt to delete allocated lot %s", purchase_id)
            raise ConflictError("Партия уже списана в продажи", ErrorCode.LOT_ALREADY_ALLOCATED)
        self.inventory.remove_lot(purchase_id)
        self.rebuild()

    def stock(self, period: records.Period) -> list[records.Stock]:
        """Ignore the lower date bound for cumulative stock."""
        lots: dict[int, list[records.Lot]] = defaultdict(list)
        for purchase in self.purchases(records.Period(None, period.end)):
            if purchase.remaining_qty:
                lots[purchase.product_id].append(
                    records.Lot(
                        purchase_id=purchase.id,
                        date=purchase.date,
                        remaining_qty=purchase.remaining_qty,
                        unit_cost=purchase.unit_cost,
                        value=purchase.remaining_value,
                    )
                )
        result = []
        for product in self.catalog.products():
            rows = lots[product.id]
            qty = sum(lot.remaining_qty for lot in rows)
            value = sum(lot.value for lot in rows)
            average = (2 * value + qty) // (2 * qty) if qty else None
            result.append(
                records.Stock(
                    product_id=product.id, product_name=product.name, qty=qty, value=value, avg_cost=average, lots=rows
                )
            )
        return result
