"""PostgreSQL persistence for catalog."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import CatalogAdapter
from app.connectors import db as models
from app.core.enums import MarketplaceCode


class SqlCatalogAdapter(CatalogAdapter):
    """PostgreSQL access for catalog."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def products(self) -> list[records.Product]:
        """List internal products with their external identifiers."""
        ids: dict[int, dict[str, str]] = {p.id: {} for p in self.db.scalars(select(models.Product))}
        for pid, code, external in self.db.execute(
            select(
                models.ProductMarketplaceId.product_id, models.Marketplace.code, models.ProductMarketplaceId.external_id
            ).join(models.Marketplace)
        ):
            ids[pid][code] = external
        return [
            records.Product(id=p.id, sku=p.sku, name=p.name, external_ids=records.ExternalIds(**ids[p.id]))
            for p in self.db.scalars(select(models.Product).order_by(models.Product.id))
        ]

    def markets(self) -> list[records.Marketplace]:
        """List the marketplaces available for recording sales."""
        return [
            records.Marketplace(id=entry.id, code=MarketplaceCode(entry.code), name=entry.name)
            for entry in self.db.scalars(select(models.Marketplace).order_by(models.Marketplace.id))
        ]
