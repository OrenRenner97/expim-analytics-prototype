"""SQLAlchemy ORM models. Source of truth for the schema together with Alembic migrations.

Money columns are BIGINT kopecks (exact integer math); business dates are DATE; audit columns are TIMESTAMPTZ.
"""

import datetime as dt

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    """Declarative base for all models."""


class Product(Base):
    """Internal product card; ``sku`` is the single identity across marketplaces."""

    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    sku: Mapped[str] = mapped_column(String(64), unique=True)
    name: Mapped[str] = mapped_column(String(255))


class Marketplace(Base):
    """Sales channel (Ozon, Wildberries, ...)."""

    __tablename__ = "marketplaces"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(16), unique=True)
    name: Mapped[str] = mapped_column(String(64))


class ProductMarketplaceId(Base):
    """Mapping of a product to its identifier on a specific marketplace (Ozon offer_id, WB nmId)."""

    __tablename__ = "product_marketplace_ids"

    marketplace_id: Mapped[int] = mapped_column(ForeignKey("marketplaces.id"), primary_key=True)
    external_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), index=True)


class Purchase(Base):
    """Goods receipt = FIFO lot."""

    __tablename__ = "purchases"
    __table_args__ = (
        CheckConstraint("qty > 0", name="ck_purchases_qty_positive"),
        CheckConstraint("unit_cost >= 0", name="ck_purchases_cost_non_negative"),
        Index("ix_purchases_product_date", "product_id", "date", "id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    date: Mapped[dt.date] = mapped_column(Date)
    qty: Mapped[int] = mapped_column(Integer)
    unit_cost: Mapped[int] = mapped_column(BigInteger)
    supplier: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Sale(Base):
    """Marketplace sale; ``(marketplace_id, external_id)`` makes API re-imports idempotent."""

    __tablename__ = "sales"
    __table_args__ = (
        CheckConstraint("qty > 0", name="ck_sales_qty_positive"),
        CheckConstraint("unit_price >= 0", name="ck_sales_price_non_negative"),
        UniqueConstraint("marketplace_id", "external_id", name="uq_sales_marketplace_external"),
        Index("ix_sales_date", "date"),
        Index("ix_sales_product_date", "product_id", "date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    marketplace_id: Mapped[int] = mapped_column(ForeignKey("marketplaces.id"))
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    date: Mapped[dt.date] = mapped_column(Date)
    qty: Mapped[int] = mapped_column(Integer)
    unit_price: Mapped[int] = mapped_column(BigInteger)
    external_id: Mapped[str | None] = mapped_column(String(64))
    source: Mapped[str] = mapped_column(String(16), server_default="manual")
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Return(Base):
    """Customer return of (part of) a sale."""

    __tablename__ = "returns"
    __table_args__ = (CheckConstraint("qty > 0", name="ck_returns_qty_positive"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    sale_id: Mapped[int] = mapped_column(ForeignKey("sales.id", ondelete="CASCADE"), index=True)
    date: Mapped[dt.date] = mapped_column(Date)
    qty: Mapped[int] = mapped_column(Integer)
    external_id: Mapped[str | None] = mapped_column(String(64))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Expense(Base):
    """Marketplace expense; ``sale_id`` NULL means a period-level (unallocated) expense."""

    __tablename__ = "expenses"
    __table_args__ = (
        CheckConstraint("type IN ('commission','logistics','ads','storage','other')", name="ck_expenses_type"),
        UniqueConstraint("marketplace_id", "external_id", name="uq_expenses_marketplace_external"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    sale_id: Mapped[int | None] = mapped_column(ForeignKey("sales.id", ondelete="CASCADE"), index=True)
    marketplace_id: Mapped[int] = mapped_column(ForeignKey("marketplaces.id"))
    product_id: Mapped[int | None] = mapped_column(ForeignKey("products.id"))
    date: Mapped[dt.date] = mapped_column(Date)
    type: Mapped[str] = mapped_column(String(16))
    amount: Mapped[int] = mapped_column(BigInteger)
    external_id: Mapped[str | None] = mapped_column(String(64))
    created_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class FifoAllocation(Base):
    """Derived: which purchase lot covered which sale. Fully rebuilt from facts by the FIFO engine."""

    __tablename__ = "fifo_allocations"
    __table_args__ = (CheckConstraint("qty > 0", name="ck_alloc_qty_positive"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    sale_id: Mapped[int] = mapped_column(ForeignKey("sales.id", ondelete="CASCADE"), index=True)
    purchase_id: Mapped[int] = mapped_column(ForeignKey("purchases.id", ondelete="CASCADE"), index=True)
    qty: Mapped[int] = mapped_column(Integer)
    unit_cost: Mapped[int] = mapped_column(BigInteger)


class RawApiEvent(Base):
    """Append-only raw marketplace payloads; a changed payload is stored as a new version (new hash)."""

    __tablename__ = "raw_api_events"
    __table_args__ = (
        UniqueConstraint("marketplace_id", "endpoint", "external_id", "payload_hash", name="uq_raw_event_version"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    marketplace_id: Mapped[int] = mapped_column(ForeignKey("marketplaces.id"))
    endpoint: Mapped[str] = mapped_column(String(128))
    external_id: Mapped[str] = mapped_column(String(64))
    payload_hash: Mapped[str] = mapped_column(String(64))
    payload: Mapped[dict[str, object]] = mapped_column(JSONB)
    received_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
