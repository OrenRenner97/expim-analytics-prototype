"""Domain rules for catalog."""

from app.adapters import records
from app.adapters.base import CatalogAdapter
from app.core.base import Loggable
from app.core.enums import ErrorCode, MarketplaceCode
from app.core.exceptions import NotFoundError


class Catalog(Loggable):
    """Resolve internal products and marketplace codes."""

    def __init__(self, catalog: CatalogAdapter) -> None:
        self.catalog = catalog

    def products(self) -> list[records.Product]:
        """List internal products with their external identifiers."""
        return self.catalog.products()

    def markets(self) -> list[records.Marketplace]:
        """List the marketplaces available for recording sales."""
        return self.catalog.markets()

    def require(self, product_id: int) -> None:
        """Reject an unknown product before recording an operation."""
        if not any(entry.id == product_id for entry in self.products()):
            raise NotFoundError("Товар не найден", ErrorCode.PRODUCT_NOT_FOUND)

    def market_id(self, code: MarketplaceCode) -> int:
        """Resolve a marketplace code without assuming a sequence value."""
        for market in self.markets():
            if market.code == code:
                return market.id
        raise NotFoundError("Площадка не найдена", ErrorCode.MARKETPLACE_NOT_FOUND)
