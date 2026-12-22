"""Transport boundary for marketplace operations."""

from abc import ABC, abstractmethod

from app.core.enums import MarketplaceCode


class MarketplaceApiConnector(ABC):
    """Retrieve raw operations without interpreting marketplace-specific fields."""

    @abstractmethod
    def fetch_operations(self, code: MarketplaceCode) -> list[dict[str, object]]:
        """Fetch the operations supplied by the selected marketplace.

        Raises:
            ExternalServiceError: The source is unavailable or its response is malformed.
        """
