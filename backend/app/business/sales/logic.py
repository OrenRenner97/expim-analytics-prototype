"""Domain rules for sales."""

from app.adapters import records
from app.adapters.base import SalesAdapter
from app.business.analytics import Analytics
from app.business.catalog import Catalog
from app.business.inventory import Inventory
from app.core.base import Loggable
from app.core.enums import ErrorCode, OperationSource
from app.core.exceptions import NotFoundError


class Sales(Loggable):
    """Validate sale changes and expose their underlying costs."""

    def __init__(self, sales: SalesAdapter, analytics: Analytics, catalog: Catalog, inventory: Inventory) -> None:
        self.sales = sales
        self.analytics = analytics
        self.catalog = catalog
        self.inventory = inventory

    def detail(self, sale_id: int) -> records.Detail:
        """Trace one sale to its purchase lots and individual charges."""
        rows = self.analytics.sales(records.Period(None, None), sale_id)
        if not rows:
            raise NotFoundError("Продажа не найдена", ErrorCode.SALE_NOT_FOUND)
        sale_row = rows[0]
        return records.Detail(
            id=sale_row.id,
            date=sale_row.date,
            marketplace_code=sale_row.marketplace_code,
            marketplace_name=sale_row.marketplace_name,
            product_id=sale_row.product_id,
            product_name=sale_row.product_name,
            qty=sale_row.qty,
            unit_price=sale_row.unit_price,
            revenue=sale_row.revenue,
            cogs=sale_row.cogs,
            expenses=sale_row.expenses,
            profit=sale_row.profit,
            margin_pct=sale_row.margin_pct,
            allocations=self.sales.splits(sale_id),
            expense_items=self.sales.expenses(sale_id),
        )

    def sell(self, item: records.Order) -> records.Detail:
        """Record a sale and its attributable expenses."""
        self.catalog.require(item.product_id)
        sale_id = self.sales.sell(item, self.catalog.market_id(item.marketplace_code), OperationSource.MANUAL)
        self.inventory.rebuild()
        return self.detail(sale_id)

    def remove_sale(self, sale_id: int) -> None:
        """Delete a sale and its dependent expenses and allocations."""
        self.detail(sale_id)
        self.sales.remove_sale(sale_id)
        self.inventory.rebuild()
