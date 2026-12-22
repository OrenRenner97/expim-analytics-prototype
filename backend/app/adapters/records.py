"""Immutable records shared across layers. All money is in integer kopecks."""

from dataclasses import dataclass
from datetime import date as calendar_date

from app.core.enums import ExpenseType, MarketplaceCode


@dataclass(frozen=True)
class Period:
    """Inclusive date bounds. A missing bound leaves that side open."""

    start: calendar_date | None
    end: calendar_date | None


@dataclass(frozen=True)
class ExternalIds:
    """Marketplace identifiers for the same internal SKU."""

    ozon: str
    wb: str


@dataclass(frozen=True)
class Product:
    """Catalog item with identifiers used to match external sales."""

    id: int
    sku: str
    name: str
    external_ids: ExternalIds


@dataclass(frozen=True)
class Marketplace:
    """Sales channel from the reference catalog."""

    id: int
    code: MarketplaceCode
    name: str


@dataclass(frozen=True)
class Receipt:
    """Incoming stock before assignment of a purchase identifier."""

    product_id: int
    date: calendar_date
    qty: int
    unit_cost: int


@dataclass(frozen=True)
class Order:
    """Sale input including its three attributable fees."""

    product_id: int
    date: calendar_date
    qty: int
    marketplace_code: MarketplaceCode
    unit_price: int
    commission: int
    logistics: int
    ads: int


@dataclass(frozen=True)
class Movement:
    """Dated quantity used for FIFO replay. Only receipts carry a cost."""

    id: int
    product_id: int
    date: calendar_date
    qty: int
    unit_cost: int
    product_name: str = "товар"


@dataclass(frozen=True)
class Allocation:
    """Quantity from one purchase consumed by one sale."""

    sale_id: int
    purchase_id: int
    qty: int
    unit_cost: int


@dataclass(frozen=True)
class Purchase:
    """Original receipt and the portion remaining at the reporting cutoff."""

    id: int
    date: calendar_date
    product_id: int
    product_name: str
    qty: int
    unit_cost: int
    total: int
    remaining_qty: int
    remaining_value: int


@dataclass(frozen=True)
class Lot:
    """Unsold portion of a single purchase at its original cost."""

    purchase_id: int
    date: calendar_date
    remaining_qty: int
    unit_cost: int
    value: int


@dataclass(frozen=True)
class Stock:
    """On-hand units and weighted cost for one product."""

    product_id: int
    product_name: str
    qty: int
    value: int
    avg_cost: int | None
    lots: list[Lot]


@dataclass(frozen=True)
class Expenses:
    """Fee breakdown with the total charged to the seller."""

    commission: int
    logistics: int
    ads: int
    total: int


@dataclass(frozen=True)
class Expense:
    """Individual expense linked to a sale."""

    id: int
    type: ExpenseType
    amount: int


@dataclass(frozen=True)
class Split:
    """Trace from a sale to a purchase with its extended cost."""

    purchase_id: int
    purchase_date: calendar_date
    qty: int
    unit_cost: int
    amount: int


@dataclass(frozen=True)
class Line:
    """Aggregate returned by the reporting query for one group or sale."""

    id: int | None
    date: calendar_date | None
    unit_price: int | None
    pid: int | None
    mid: int | None
    sales_count: int
    qty: int
    revenue: int
    cogs: int
    commission: int
    logistics: int
    ads: int
    expenses_total: int
    profit: int
    product_name: str | None
    marketplace_code: MarketplaceCode | None
    marketplace_name: str | None
    margin_pct: float | None


@dataclass(frozen=True)
class Summary:
    """Period profit and loss alongside stock at the closing date."""

    revenue: int
    cogs: int
    expenses: Expenses
    profit: int
    margin_pct: float | None
    stock_value: int
    stock_qty: int
    sales_count: int
    period: Period


@dataclass(frozen=True)
class Report:
    """Financial metrics keyed by product, marketplace or both."""

    key: str
    product_id: int | None
    product_name: str | None
    marketplace_code: MarketplaceCode | None
    marketplace_name: str | None
    qty: int
    revenue: int
    cogs: int
    commission: int
    logistics: int
    ads: int
    expenses_total: int
    profit: int
    margin_pct: float | None


@dataclass(frozen=True)
class Sale:
    """Revenue, costs and contribution margin for a single sale."""

    id: int
    date: calendar_date
    marketplace_code: MarketplaceCode
    marketplace_name: str
    product_id: int
    product_name: str
    qty: int
    unit_price: int
    revenue: int
    cogs: int
    expenses: Expenses
    profit: int
    margin_pct: float | None


@dataclass(frozen=True)
class Detail(Sale):
    """Sale with the underlying FIFO allocations and expenses."""

    allocations: list[Split]
    expense_items: list[Expense]


@dataclass(frozen=True)
class Sync:
    """Counts of received, inserted, corrected and unchanged sales."""

    received: int
    inserted: int
    updated: int
    skipped: int


@dataclass(frozen=True)
class Demo:
    """Reference catalog and operations for the December demonstration."""

    products: list[Product]
    purchases: list[Receipt]
    sales: list[Order]


@dataclass(frozen=True)
class Event:
    """Canonical raw payload and the corresponding normalized sale."""

    external_id: str
    payload: str
    order: Order
