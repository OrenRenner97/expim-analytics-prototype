"""PostgreSQL persistence for integrations."""

import json
from datetime import date
from decimal import Decimal
from hashlib import sha256

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import IntegrationsAdapter
from app.connectors import db as models
from app.connectors.marketplace import MarketplaceApiConnector
from app.core.enums import MarketplaceCode
from app.core.exceptions import AdapterError, ConnectorError, EntityNotFoundError
from app.core.money import to_kopecks


class SqlIntegrationsAdapter(IntegrationsAdapter):
    """PostgreSQL access for integrations."""

    def __init__(self, db: Session, source: MarketplaceApiConnector) -> None:
        self.db = db
        self.source = source

    def fetch(self, code: MarketplaceCode, market_id: int) -> list[records.Event]:
        """Map marketplace-specific identifiers and prices to internal orders."""
        field = "offer_id" if code == MarketplaceCode.OZON else "nmId"
        result = []
        try:
            for raw in self.source.fetch_operations(code):
                identity = models.ProductMarketplaceId
                product_id = self.db.scalar(
                    select(identity.product_id).where(
                        identity.marketplace_id == market_id, identity.external_id == str(raw[field])
                    )
                )
                if product_id is None:
                    raise EntityNotFoundError("Неизвестный товар в ответе площадки")
                qty = raw["qty"]
                if type(qty) is not int:
                    raise ValueError("Expected an integer quantity")
                order = records.Order(
                    product_id=product_id,
                    date=date.fromisoformat(str(raw["date"])),
                    qty=qty,
                    marketplace_code=code,
                    unit_price=to_kopecks(Decimal(str(raw["unit_price"]))),
                    commission=to_kopecks(Decimal(str(raw["commission"]))),
                    ads=to_kopecks(Decimal(str(raw["ads"]))),
                    logistics=to_kopecks(Decimal(str(raw["logistics"]))),
                )
                payload = json.dumps(raw, sort_keys=True, default=str, ensure_ascii=False)
                result.append(records.Event(external_id=str(raw["external_id"]), payload=payload, order=order))
        except (ConnectorError, KeyError, ValueError, ArithmeticError, TypeError) as exc:
            raise AdapterError("Некорректный ответ площадки") from exc
        return result

    def archive(self, event: records.Event, market_id: int) -> None:
        """Store one raw event per distinct payload version."""
        query = insert(models.RawApiEvent).values(
            marketplace_id=market_id,
            endpoint="sales",
            external_id=event.external_id,
            payload=json.loads(event.payload),
            payload_hash=sha256(event.payload.encode()).hexdigest(),
        )
        self.db.execute(query.on_conflict_do_nothing())

    def find_sale(self, market_id: int, external_id: str) -> int | None:
        """Resolve the external identifier within its marketplace."""
        return self.db.scalar(
            select(models.Sale.id).where(
                models.Sale.marketplace_id == market_id, models.Sale.external_id == external_id
            )
        )
