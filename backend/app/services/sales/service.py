"""Transactional use cases for sales."""

from app.business import records
from app.business.sales import Sales
from app.services.common import Service, handle_business_errors


class SalesService(Service[Sales]):
    """Coordinate sales operations within a request transaction."""

    @handle_business_errors
    def detail(self, sale_id: int) -> records.Detail:
        """Trace one sale to its purchase lots and individual charges."""
        with self.transaction(False):
            return self.logic.detail(sale_id)

    @handle_business_errors
    def sell(self, item: records.Order) -> records.Detail:
        """Record a sale and its attributable expenses."""
        with self.transaction(True):
            return self.logic.sell(item)

    @handle_business_errors
    def remove_sale(self, sale_id: int) -> None:
        """Delete a sale and its dependent expenses and allocations."""
        with self.transaction(True):
            self.logic.remove_sale(sale_id)
