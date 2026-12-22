"""HTTP request validation and response serialization in rubles."""

from datetime import date as calendar_date
from decimal import Decimal
from typing import Annotated, TypeAlias

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer

from app.core.enums import ExpenseType, MarketplaceCode
from app.core.money import to_kopecks, to_rubles
from app.services import records

Rubles: TypeAlias = Annotated[int, PlainSerializer(to_rubles, return_type=float)]
Amount: TypeAlias = Annotated[Decimal, Field(ge=0, max_digits=11, decimal_places=2)]


class OperationRequest(BaseModel):
    """Shared validation for quantity, product and operation date."""

    model_config = ConfigDict(extra="forbid")
    product_id: int = Field(gt=0, strict=True, le=2147483647)
    date: calendar_date
    qty: int = Field(gt=0, strict=True, le=1000000)


class PurchaseRequest(OperationRequest):
    """New purchase with a nonnegative ruble cost per unit."""

    unit_cost: Amount

    def record(self) -> records.Receipt:
        """Convert a validated request into a domain record in kopecks."""
        return records.Receipt(
            product_id=self.product_id, date=self.date, qty=self.qty, unit_cost=to_kopecks(self.unit_cost)
        )


class SaleRequest(OperationRequest):
    """New sale with a unit price and optional fees in rubles."""

    marketplace_code: MarketplaceCode
    unit_price: Amount
    commission: Amount = Decimal(0)
    logistics: Amount = Decimal(0)
    ads: Amount = Decimal(0)

    def record(self) -> records.Order:
        """Convert a validated request into a domain record in kopecks."""
        return records.Order(
            product_id=self.product_id,
            date=self.date,
            qty=self.qty,
            marketplace_code=self.marketplace_code,
            unit_price=to_kopecks(self.unit_price),
            commission=to_kopecks(self.commission),
            logistics=to_kopecks(self.logistics),
            ads=to_kopecks(self.ads),
        )


class Output(BaseModel):
    """Validate immutable records by reading attributes."""

    model_config = ConfigDict(from_attributes=True)


class StatusOut(Output):
    """Service liveness or database readiness result."""

    status: str


class PeriodOut(Output):
    """Inclusive date bounds. A missing bound leaves that side open."""

    start: calendar_date | None = Field(serialization_alias="from")
    end: calendar_date | None = Field(serialization_alias="to")


class ExternalIdsOut(Output):
    """Marketplace identifiers for the same internal SKU."""

    ozon: str
    wb: str


class ProductOut(Output):
    """Catalog item with identifiers used to match external sales."""

    id: int
    sku: str
    name: str
    external_ids: ExternalIdsOut


class MarketplaceOut(Output):
    """Sales channel from the reference catalog."""

    id: int
    code: MarketplaceCode
    name: str


class PurchaseOut(Output):
    """Original receipt and the portion remaining at the reporting cutoff."""

    id: int
    date: calendar_date
    product_id: int
    product_name: str
    qty: int
    unit_cost: Rubles
    total: Rubles
    remaining_qty: int
    remaining_value: Rubles


class LotOut(Output):
    """Unsold portion of a single purchase at its original cost."""

    purchase_id: int
    date: calendar_date
    remaining_qty: int
    unit_cost: Rubles
    value: Rubles


class StockOut(Output):
    """On-hand units and weighted cost for one product."""

    product_id: int
    product_name: str
    qty: int
    value: Rubles
    avg_cost: Rubles | None
    lots: list[LotOut]


class ExpensesOut(Output):
    """Fee breakdown with the total charged to the seller."""

    commission: Rubles
    logistics: Rubles
    ads: Rubles
    total: Rubles


class ExpenseOut(Output):
    """Individual expense linked to a sale."""

    id: int
    type: ExpenseType
    amount: Rubles


class SplitOut(Output):
    """Trace from a sale to a purchase with its extended cost."""

    purchase_id: int
    purchase_date: calendar_date
    qty: int
    unit_cost: Rubles
    amount: Rubles


class SummaryOut(Output):
    """Period profit and loss alongside stock at the closing date."""

    revenue: Rubles
    cogs: Rubles
    expenses: ExpensesOut
    profit: Rubles
    margin_pct: float | None
    stock_value: Rubles
    stock_qty: int
    sales_count: int
    period: PeriodOut


class ReportOut(Output):
    """Financial metrics keyed by product, marketplace or both."""

    key: str
    product_id: int | None
    product_name: str | None
    marketplace_code: MarketplaceCode | None
    marketplace_name: str | None
    qty: int
    revenue: Rubles
    cogs: Rubles
    commission: Rubles
    logistics: Rubles
    ads: Rubles
    expenses_total: Rubles
    profit: Rubles
    margin_pct: float | None


class SaleOut(Output):
    """Revenue, costs and contribution margin for a single sale."""

    id: int
    date: calendar_date
    marketplace_code: MarketplaceCode
    marketplace_name: str
    product_id: int
    product_name: str
    qty: int
    unit_price: Rubles
    revenue: Rubles
    cogs: Rubles
    expenses: ExpensesOut
    profit: Rubles
    margin_pct: float | None


class DetailOut(SaleOut):
    """Sale with the underlying FIFO allocations and expenses."""

    allocations: list[SplitOut]
    expense_items: list[ExpenseOut]


class SyncOut(Output):
    """Counts of received, inserted, corrected and unchanged sales."""

    received: int
    inserted: int
    updated: int
    skipped: int
