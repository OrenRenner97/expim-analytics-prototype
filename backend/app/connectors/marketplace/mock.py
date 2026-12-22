"""File-backed marketplace API for local demonstrations."""

from pathlib import Path

from app.connectors.files import JsonFileConnector
from app.core.enums import MarketplaceCode
from app.core.exceptions import ConnectorError, ExternalServiceError

from .base import MarketplaceApiConnector


class FileMockMarketplaceConnector(MarketplaceApiConnector):
    """Serve a separate operation feed for each supported marketplace."""

    def __init__(self, mock_dir: Path) -> None:
        self.mock_dir = mock_dir

    def fetch_operations(self, code: MarketplaceCode) -> list[dict[str, object]]:
        """Read and validate the response envelope for a marketplace."""
        try:
            payload = JsonFileConnector(self.mock_dir / f"{code.value}.json").read()
        except ConnectorError as exc:
            raise ExternalServiceError(f"Cannot load {code.value} operations") from exc
        if not isinstance(payload, list) or not all(isinstance(row, dict) for row in payload):
            raise ExternalServiceError(f"Expected a list of {code.value} operations")
        return payload
