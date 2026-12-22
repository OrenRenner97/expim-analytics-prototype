"""Transactional use cases for analytics."""

from app.business import records
from app.business.analytics import Analytics
from app.core.enums import ReportGroup
from app.services.common import Service, handle_business_errors


class AnalyticsService(Service[Analytics]):
    """Coordinate analytics operations within a request transaction."""

    @handle_business_errors
    def summary(self, period: records.Period) -> records.Summary:
        """Combine period totals with the closing inventory balance."""
        with self.transaction(False):
            return self.logic.summary(period)

    @handle_business_errors
    def report(self, period: records.Period, group: ReportGroup) -> list[records.Report]:
        """Group financial results by the requested reporting dimension."""
        with self.transaction(False):
            return self.logic.report(period, group)

    @handle_business_errors
    def sales(self, period: records.Period) -> list[records.Sale]:
        """List sales with revenue and cost for the selected period."""
        with self.transaction(False):
            return self.logic.sales(period)
