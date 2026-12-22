"""Transactional use cases for catalog."""

from app.business import records
from app.business.catalog import Catalog
from app.services.common import Service, handle_business_errors


class CatalogService(Service[Catalog]):
    """Coordinate catalog operations within a request transaction."""

    @handle_business_errors
    def products(self) -> list[records.Product]:
        """List internal products with their external identifiers."""
        with self.transaction(False):
            return self.logic.products()

    @handle_business_errors
    def markets(self) -> list[records.Marketplace]:
        """List the marketplaces available for recording sales."""
        with self.transaction(False):
            return self.logic.markets()
