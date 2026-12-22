"""PostgreSQL persistence for demo."""

from datetime import date

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import DemoAdapter
from app.connectors import db as models
from app.connectors.files import JsonFileConnector
from app.core.enums import MarketplaceCode
from app.core.exceptions import AdapterError, ConnectorError
from app.core.money import to_kopecks


class SqlDemoAdapter(DemoAdapter):
    """PostgreSQL access for demo."""

    def __init__(self, db: Session, source: JsonFileConnector) -> None:
        self.db = db
        self.source = source

    def load(self) -> records.Demo:
        """Parse the demonstration fixture and convert rubles to kopecks."""
        try:
            data = self.source.read()
        except ConnectorError as exc:
            raise AdapterError("Не удалось загрузить демо-данные") from exc
        if not isinstance(data, dict) or not all(
            isinstance(data.get(k), list) for k in ("products", "purchases", "sales")
        ):
            raise AdapterError("Некорректная структура демо-данных")
        products = [
            records.Product(
                id=p["id"], sku=p["sku"], name=p["name"], external_ids=records.ExternalIds(**p["external_ids"])
            )
            for p in data["products"]
        ]
        for lot in data["purchases"]:
            lot["date"] = date.fromisoformat(lot["date"])
            lot["unit_cost"] = to_kopecks(lot["unit_cost"])
        for sale in data["sales"]:
            sale["date"] = date.fromisoformat(sale["date"])
            sale["marketplace_code"] = MarketplaceCode(sale["marketplace_code"])
            for field in ("unit_price", "commission", "logistics", "ads"):
                sale[field] = to_kopecks(sale[field])
        return records.Demo(
            products=products,
            purchases=[records.Receipt(**p) for p in data["purchases"]],
            sales=[records.Order(**s) for s in data["sales"]],
        )

    def reset(self, products: list[records.Product]) -> None:
        """Clear demo facts and restore products, preserving marketplace reference rows."""
        self.db.execute(text("TRUNCATE raw_api_events, products RESTART IDENTITY CASCADE"))
        for product in products:
            self.db.add(models.Product(sku=product.sku, name=product.name))
        self.db.flush()
        for market in self.db.scalars(select(models.Marketplace)):
            for product in products:
                self.db.add(
                    models.ProductMarketplaceId(
                        product_id=product.id,
                        marketplace_id=market.id,
                        external_id=getattr(product.external_ids, market.code),
                    )
                )
        self.db.flush()
