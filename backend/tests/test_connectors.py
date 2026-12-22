"""Transport tests independent of PostgreSQL."""

from decimal import Decimal
from pathlib import Path

import pytest

from app.connectors.files import JsonFileConnector
from app.connectors.marketplace import FileMockMarketplaceConnector
from app.core.enums import MarketplaceCode
from app.core.exceptions import ConnectorError, ExternalServiceError


def test_json_file_missing_raises_connector_error(tmp_path: Path) -> None:
    """Translate filesystem errors and retain the original cause."""
    with pytest.raises(ConnectorError) as error:
        JsonFileConnector(tmp_path / "missing.json").read()
    assert isinstance(error.value.__cause__, FileNotFoundError)


def test_marketplace_fetch_preserves_fractional_price(tmp_path: Path) -> None:
    """Keep amounts exact before normalization."""
    (tmp_path / "ozon.json").write_text('[{"unit_price":12.35}]')
    rows = FileMockMarketplaceConnector(tmp_path).fetch_operations(MarketplaceCode.OZON)
    assert rows == [{"unit_price": Decimal("12.35")}]


@pytest.mark.parametrize("body", ["{", "{}", "[null]"])
def test_marketplace_malformed_response_fails(tmp_path: Path, body: str) -> None:
    """Reject invalid JSON and unexpected response shapes."""
    (tmp_path / "wb.json").write_text(body)
    with pytest.raises(ExternalServiceError):
        FileMockMarketplaceConnector(tmp_path).fetch_operations(MarketplaceCode.WB)
