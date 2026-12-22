"""Local JSON input with exact decimal parsing."""

import json
from decimal import Decimal
from pathlib import Path

from app.core.exceptions import ConnectorError


class JsonFileConnector:
    """Read a configured JSON document on demand."""

    def __init__(self, path: Path) -> None:
        self.path = path

    def read(self) -> object:
        """Decode UTF-8 JSON, preserving fractional amounts as decimals.

        Raises:
            ConnectorError: The file cannot be read or contains invalid JSON.
        """
        try:
            with self.path.open(encoding="utf-8") as source:
                return json.load(source, parse_float=Decimal)
        except (OSError, ValueError, ArithmeticError) as exc:
            raise ConnectorError(f"Cannot read JSON file {self.path.name}") from exc
