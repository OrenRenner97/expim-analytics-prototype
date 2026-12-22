"""Storage contracts used by business components."""

from abc import ABC, abstractmethod

from app.adapters import records
from app.core.enums import MarketplaceCode, OperationSource


class CatalogAdapter(ABC):
    """Persistence contract for catalog."""

    @abstractmethod
    def products(self) -> list[records.Product]:
        """List internal products with their external identifiers."""

    @abstractmethod
    def markets(self) -> list[records.Marketplace]:
        """List the marketplaces available for recording sales."""


class InventoryAdapter(ABC):
    """Persistence contract for inventory."""

    @abstractmethod
    def movements(self, outgoing: bool) -> list[records.Movement]:
        """Read all receipts or sales for chronological replay."""

    @abstractmethod
    def replace(self, rows: list[records.Allocation]) -> None:
        """Replace the derived allocation rows in the current transaction."""

    @abstractmethod
    def receive(self, item: records.Receipt) -> int:
        """Record a purchase with its original date and unit cost."""

    @abstractmethod
    def remove_lot(self, purchase_id: int) -> None:
        """Delete an unused purchase from the ledger."""

    @abstractmethod
    def purchases(self, period: records.Period) -> list[records.Purchase]:
        """List receipts with remaining quantities at the upper date bound."""


class SalesAdapter(ABC):
    """Persistence contract for sales."""

    @abstractmethod
    def matches(self, sale_id: int, item: records.Order) -> bool:
        """Compare the current sale and all fees with a normalized order."""

    @abstractmethod
    def correct(self, sale_id: int, item: records.Order) -> None:
        """Apply a corrected sale and replace its fees without changing its ID."""

    @abstractmethod
    def sell(
        self, item: records.Order, marketplace_id: int, source: OperationSource, external: str | None = None
    ) -> int:
        """Record a sale and its attributable expenses."""

    @abstractmethod
    def remove_sale(self, sale_id: int) -> None:
        """Delete a sale and its dependent expenses and allocations."""

    @abstractmethod
    def splits(self, sale_id: int) -> list[records.Split]:
        """List the lots consumed by a sale in FIFO order."""

    @abstractmethod
    def expenses(self, sale_id: int) -> list[records.Expense]:
        """Read the individual fees attributed to a sale."""


class AnalyticsAdapter(ABC):
    """Persistence contract for analytics."""

    @abstractmethod
    def lines(self, mode: str, period: records.Period, sale_id: int | None = None) -> list[records.Line]:
        """Aggregate sales by dimension after separately summing costs and fees."""


class DemoAdapter(ABC):
    """Persistence contract for demo."""

    @abstractmethod
    def load(self) -> records.Demo:
        """Parse the demonstration fixture and convert rubles to kopecks."""

    @abstractmethod
    def reset(self, products: list[records.Product]) -> None:
        """Clear demo facts and restore products, preserving marketplace reference rows."""


class IntegrationsAdapter(ABC):
    """Persistence contract for integrations."""

    @abstractmethod
    def fetch(self, code: MarketplaceCode, market_id: int) -> list[records.Event]:
        """Map marketplace-specific identifiers and prices to internal orders."""

    @abstractmethod
    def archive(self, event: records.Event, market_id: int) -> None:
        """Store one raw event per distinct payload version."""

    @abstractmethod
    def find_sale(self, market_id: int, external_id: str) -> int | None:
        """Resolve the external identifier within its marketplace."""
