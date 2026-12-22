"""PostgreSQL persistence for sales."""

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import SalesAdapter
from app.connectors import db as models
from app.core.enums import ExpenseType, OperationSource


class SqlSalesAdapter(SalesAdapter):
    """PostgreSQL access for sales."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def sell(
        self, item: records.Order, marketplace_id: int, source: OperationSource, external: str | None = None
    ) -> int:
        """Record a sale and its attributable expenses."""
        sale = models.Sale(
            product_id=item.product_id,
            marketplace_id=marketplace_id,
            date=item.date,
            qty=item.qty,
            unit_price=item.unit_price,
            source=source,
            external_id=external,
        )
        self.db.add(sale)
        self.db.flush()
        self._fees(sale.id, marketplace_id, item)
        return sale.id

    def _fees(self, sale_id: int, marketplace_id: int, item: records.Order) -> None:
        for kind, amount in [
            (ExpenseType.COMMISSION, item.commission),
            (ExpenseType.LOGISTICS, item.logistics),
            (ExpenseType.ADS, item.ads),
        ]:
            self.db.add(
                models.Expense(
                    sale_id=sale_id,
                    marketplace_id=marketplace_id,
                    product_id=item.product_id,
                    date=item.date,
                    type=kind,
                    amount=amount,
                )
            )
        self.db.flush()

    def matches(self, sale_id: int, item: records.Order) -> bool:
        """Compare the current sale and all fees with a normalized order."""
        sale = self.db.get_one(models.Sale, sale_id)
        fees = {e.type: e.amount for e in self.expenses(sale_id)}
        return (
            sale.product_id == item.product_id
            and sale.date == item.date
            and sale.qty == item.qty
            and sale.unit_price == item.unit_price
            and fees
            == {
                ExpenseType.COMMISSION: item.commission,
                ExpenseType.LOGISTICS: item.logistics,
                ExpenseType.ADS: item.ads,
            }
        )

    def correct(self, sale_id: int, item: records.Order) -> None:
        """Apply a corrected sale and replace its fees without changing its ID."""
        marketplace_id = self.db.get_one(models.Sale, sale_id).marketplace_id
        self.db.execute(
            update(models.Sale)
            .where(models.Sale.id == sale_id)
            .values(
                product_id=item.product_id,
                date=item.date,
                qty=item.qty,
                unit_price=item.unit_price,
                updated_at=func.now(),
            )
        )
        self.db.execute(delete(models.Expense).where(models.Expense.sale_id == sale_id))
        self._fees(sale_id, marketplace_id, item)

    def remove_sale(self, sale_id: int) -> None:
        """Delete a sale and its dependent expenses and allocations."""
        self.db.execute(delete(models.Sale).where(models.Sale.id == sale_id))

    def splits(self, sale_id: int) -> list[records.Split]:
        """List the lots consumed by a sale in FIFO order."""
        query = (
            select(models.FifoAllocation, models.Purchase.date)
            .join(models.Purchase)
            .where(models.FifoAllocation.sale_id == sale_id)
            .order_by(models.Purchase.date, models.Purchase.id)
        )
        return [
            records.Split(
                purchase_id=a.purchase_id, purchase_date=d, qty=a.qty, unit_cost=a.unit_cost, amount=a.qty * a.unit_cost
            )
            for a, d in self.db.execute(query)
        ]

    def expenses(self, sale_id: int) -> list[records.Expense]:
        """Read the individual fees attributed to a sale."""
        query = select(models.Expense).where(models.Expense.sale_id == sale_id).order_by(models.Expense.id)
        return [records.Expense(id=e.id, type=ExpenseType(e.type), amount=e.amount) for e in self.db.scalars(query)]
