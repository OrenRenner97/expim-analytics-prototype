"""Domain rules for integrations."""

from app.adapters import records
from app.adapters.base import IntegrationsAdapter, SalesAdapter
from app.business.catalog import Catalog
from app.business.inventory import Inventory
from app.core.base import Loggable
from app.core.enums import ErrorCode, MarketplaceCode, OperationSource
from app.core.exceptions import EntityNotFoundError, NotFoundError, ValidationError


class Integrations(Loggable):
    """Reconcile marketplace corrections by channel and external identifier."""

    def __init__(
        self, events: IntegrationsAdapter, orders: SalesAdapter, catalog: Catalog, inventory: Inventory
    ) -> None:
        self.events = events
        self.orders = orders

        self.catalog = catalog
        self.inventory = inventory

    def sync(self, code: MarketplaceCode) -> records.Sync:
        """Apply the latest version of each external sale in one transaction."""
        market_id = self.catalog.market_id(code)
        source = OperationSource.OZON_API if code == MarketplaceCode.OZON else OperationSource.WB_API
        try:
            events = self.events.fetch(code, market_id)
        except EntityNotFoundError as exc:
            raise NotFoundError(exc.message, ErrorCode.PRODUCT_NOT_FOUND) from exc
        inserted = updated = skipped = 0
        for event in events:
            order = event.order
            if (
                type(order.qty) is not int
                or order.qty <= 0
                or min(order.unit_price, order.commission, order.logistics, order.ads) < 0
            ):
                raise ValidationError("Некорректные данные продажи", ErrorCode.VALIDATION_ERROR)
            self.events.archive(event, market_id)
            sale_id = self.events.find_sale(market_id, event.external_id)
            if sale_id is None:
                self.orders.sell(order, market_id, source, event.external_id)
                inserted += 1
            elif self.orders.matches(sale_id, order):
                skipped += 1
            else:
                self.orders.correct(sale_id, order)
                updated += 1
        if inserted or updated:
            self.inventory.rebuild()
        return records.Sync(received=len(events), inserted=inserted, updated=updated, skipped=skipped)
