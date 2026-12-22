"""PostgreSQL persistence for inventory."""

from dataclasses import asdict

from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import InventoryAdapter
from app.connectors import db as models


class SqlInventoryAdapter(InventoryAdapter):
    """PostgreSQL access for inventory."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def movements(self, outgoing: bool) -> list[records.Movement]:
        """Read all receipts or sales for chronological replay."""
        if outgoing:
            return [
                records.Movement(
                    id=s.id, product_id=s.product_id, date=s.date, qty=s.qty, unit_cost=0, product_name=name
                )
                for s, name in self.db.execute(select(models.Sale, models.Product.name).join(models.Product))
            ]
        return [
            records.Movement(
                id=purchase.id,
                product_id=purchase.product_id,
                date=purchase.date,
                qty=purchase.qty,
                unit_cost=purchase.unit_cost,
            )
            for purchase in self.db.scalars(select(models.Purchase))
        ]

    def replace(self, rows: list[records.Allocation]) -> None:
        """Replace the derived allocation rows in the current transaction."""
        self.db.execute(delete(models.FifoAllocation))
        self.db.add_all(models.FifoAllocation(**asdict(row)) for row in rows)
        self.db.flush()

    def receive(self, item: records.Receipt) -> int:
        """Record a purchase with its original date and unit cost."""
        lot = models.Purchase(**asdict(item))
        self.db.add(lot)
        self.db.flush()
        return lot.id

    def remove_lot(self, purchase_id: int) -> None:
        """Delete an unused purchase from the ledger."""
        self.db.execute(delete(models.Purchase).where(models.Purchase.id == purchase_id))

    def purchases(self, period: records.Period) -> list[records.Purchase]:
        """List receipts with remaining quantities at the upper date bound."""
        sql = text("""
            WITH used AS (
                SELECT a.purchase_id, SUM(a.qty) AS qty FROM fifo_allocations a
                JOIN sales s ON s.id=a.sale_id WHERE CAST(:end AS date) IS NULL OR s.date<=CAST(:end AS date)
                GROUP BY a.purchase_id
            )
            SELECT purchase.id,purchase.date,purchase.product_id,t.name AS product_name,purchase.qty,purchase.unit_cost,
                   purchase.qty*purchase.unit_cost AS total,purchase.qty-COALESCE(u.qty,0) AS remaining_qty,
                   (purchase.qty-COALESCE(u.qty,0))*purchase.unit_cost AS remaining_value
            FROM purchases purchase JOIN products t ON t.id=purchase.product_id
            LEFT JOIN used u ON u.purchase_id=purchase.id
            WHERE (CAST(:start AS date) IS NULL OR purchase.date>=CAST(:start AS date))
              AND (CAST(:end AS date) IS NULL OR purchase.date<=CAST(:end AS date))
            ORDER BY purchase.date,purchase.id
        """)
        return [records.Purchase(**row) for row in self.db.execute(sql, asdict(period)).mappings()]
