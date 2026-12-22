"""Domain rules for analytics."""

from app.adapters import records
from app.adapters.base import AnalyticsAdapter
from app.business.inventory import Inventory
from app.core.base import Loggable
from app.core.enums import ReportGroup


class Analytics(Loggable):
    """Combine financial aggregates with cumulative inventory balances."""

    def __init__(self, analytics: AnalyticsAdapter, inventory: Inventory) -> None:
        self.analytics = analytics
        self.inventory = inventory

    @staticmethod
    def fees(line: records.Line) -> records.Expenses:
        """Collect expense categories from a financial aggregate."""
        return records.Expenses(
            commission=line.commission, logistics=line.logistics, ads=line.ads, total=line.expenses_total
        )

    def summary(self, period: records.Period) -> records.Summary:
        """Combine period totals with the closing inventory balance."""
        stock = self.inventory.stock(period)
        value = sum(balance.value for balance in stock)
        qty = sum(balance.qty for balance in stock)
        rows = self.analytics.lines("summary", period)
        if not rows:
            return records.Summary(
                revenue=0,
                cogs=0,
                expenses=records.Expenses(commission=0, logistics=0, ads=0, total=0),
                profit=0,
                margin_pct=None,
                stock_value=value,
                stock_qty=qty,
                sales_count=0,
                period=period,
            )
        line = rows[0]
        return records.Summary(
            revenue=line.revenue,
            cogs=line.cogs,
            expenses=self.fees(line),
            profit=line.profit,
            margin_pct=line.margin_pct,
            stock_value=value,
            stock_qty=qty,
            sales_count=line.sales_count,
            period=period,
        )

    def report(self, period: records.Period, group: ReportGroup) -> list[records.Report]:
        """Group financial results by the requested reporting dimension."""
        result = []
        for line in self.analytics.lines(group, period):
            key = ":".join(str(k) for k in (line.pid, line.marketplace_code) if k)
            result.append(
                records.Report(
                    key=key,
                    product_id=line.pid,
                    product_name=line.product_name,
                    marketplace_code=line.marketplace_code,
                    marketplace_name=line.marketplace_name,
                    qty=line.qty,
                    revenue=line.revenue,
                    cogs=line.cogs,
                    commission=line.commission,
                    logistics=line.logistics,
                    ads=line.ads,
                    expenses_total=line.expenses_total,
                    profit=line.profit,
                    margin_pct=line.margin_pct,
                )
            )
        return result

    def sales(self, period: records.Period, sale_id: int | None = None) -> list[records.Sale]:
        """List sales with revenue and cost for the selected period."""
        result = []
        for sale_row in self.analytics.lines("sale", period, sale_id):
            assert (
                sale_row.id
                and sale_row.date
                and sale_row.marketplace_code
                and sale_row.marketplace_name
                and sale_row.pid
                and sale_row.product_name
            )
            assert sale_row.unit_price is not None
            result.append(
                records.Sale(
                    id=sale_row.id,
                    date=sale_row.date,
                    marketplace_code=sale_row.marketplace_code,
                    marketplace_name=sale_row.marketplace_name,
                    product_id=sale_row.pid,
                    product_name=sale_row.product_name,
                    qty=sale_row.qty,
                    unit_price=sale_row.unit_price,
                    revenue=sale_row.revenue,
                    cogs=sale_row.cogs,
                    expenses=self.fees(sale_row),
                    profit=sale_row.profit,
                    margin_pct=sale_row.margin_pct,
                )
            )
        return result
