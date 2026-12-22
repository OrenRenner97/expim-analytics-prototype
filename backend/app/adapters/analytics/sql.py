"""PostgreSQL persistence for analytics."""

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.adapters import records
from app.adapters.base import AnalyticsAdapter
from app.core.config import Settings


class SqlAnalyticsAdapter(AnalyticsAdapter):
    """PostgreSQL access for analytics."""

    def __init__(self, db: Session, settings: Settings) -> None:
        self.db = db
        self.settings = settings

    def lines(self, mode: str, period: records.Period, sale_id: int | None = None) -> list[records.Line]:
        """Aggregate sales by dimension after separately summing costs and fees."""
        sql = text(self.settings.report_sql_path.read_text())
        rows = self.db.execute(sql, dict(mode=mode, start=period.start, end=period.end, sale=sale_id))
        return [
            records.Line(**{**row, "margin_pct": float(row["margin_pct"]) if row["margin_pct"] is not None else None})
            for row in rows.mappings()
        ]
