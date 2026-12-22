"""Transactional use cases for inventory."""

from app.business import records
from app.business.inventory import Inventory
from app.services.common import Service, handle_business_errors


class InventoryService(Service[Inventory]):
    """Coordinate inventory operations within a request transaction."""

    @handle_business_errors
    def stock(self, period: records.Period) -> list[records.Stock]:
        """Return remaining lots and inventory value at the cutoff."""
        with self.transaction(False):
            return self.logic.stock(period)

    @handle_business_errors
    def purchases(self, period: records.Period) -> list[records.Purchase]:
        """List receipts with remaining quantities at the upper date bound."""
        with self.transaction(False):
            return self.logic.purchases(period)

    @handle_business_errors
    def receive(self, item: records.Receipt) -> records.Purchase:
        """Record a purchase with its original date and unit cost."""
        with self.transaction(True):
            return self.logic.receive(item)

    @handle_business_errors
    def remove_lot(self, purchase_id: int) -> None:
        """Delete an unused purchase from the ledger."""
        with self.transaction(True):
            self.logic.remove_lot(purchase_id)
