"""Domain rules for demo."""

from app.adapters.base import DemoAdapter, InventoryAdapter, SalesAdapter
from app.business.catalog import Catalog
from app.business.inventory import Inventory
from app.core.base import Loggable
from app.core.enums import OperationSource


class Demo(Loggable):
    """Restore a consistent catalog, operation history and allocations."""

    def __init__(
        self, demo: DemoAdapter, lots: InventoryAdapter, sales: SalesAdapter, catalog: Catalog, inventory: Inventory
    ) -> None:
        self.demo = demo
        self.lots = lots
        self.sales = sales
        self.catalog = catalog
        self.inventory = inventory

    def reset(self, only_empty: bool = False) -> None:
        """Restore the demonstration catalog and ledger."""
        if only_empty and self.catalog.products():
            return
        data = self.demo.load()
        self.demo.reset(data.products)
        for purchase in data.purchases:
            self.lots.receive(purchase)
        for sale in data.sales:
            self.sales.sell(sale, self.catalog.market_id(sale.marketplace_code), OperationSource.SEED)
        self.inventory.rebuild()
