"""Transactional use cases for integrations."""

from app.business import records
from app.business.integrations import Integrations
from app.core.enums import MarketplaceCode
from app.services.common import Service, handle_business_errors


class IntegrationsService(Service[Integrations]):
    """Coordinate integrations operations within a request transaction."""

    @handle_business_errors
    def sync(self, code: MarketplaceCode) -> records.Sync:
        """Import sales and replay FIFO when any financial fact changes."""
        with self.transaction(True):
            return self.logic.sync(code)
