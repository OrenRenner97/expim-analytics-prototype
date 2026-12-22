"""HTTP routes for analytics."""

from typing import Annotated

from fastapi import APIRouter, Depends

from app.api import deps
from app.api import schemas as s
from app.core.enums import ReportGroup
from app.services import records
from app.services.analytics import AnalyticsService

router = APIRouter(tags=["analytics"])
Provider = Annotated[AnalyticsService, Depends(deps.analytics)]


@router.get("/summary", summary="Сводка", response_model=s.SummaryOut, status_code=200)
def summary(service: Provider, period: Annotated[records.Period, Depends(deps.period)]) -> records.Summary:
    """Combine period totals with the closing inventory balance."""
    return service.summary(period)


@router.get(
    "/report", summary="Отчёт", response_model=list[s.ReportOut], status_code=200, response_model_exclude_unset=True
)
def report(
    service: Provider, period: Annotated[records.Period, Depends(deps.period)], group: ReportGroup = ReportGroup.PRODUCT
) -> list[records.Report]:
    """Group financial results by the requested reporting dimension."""
    return service.report(period, group)


@router.get("/sales", summary="Продажи", response_model=list[s.SaleOut], status_code=200)
def sales(service: Provider, period: Annotated[records.Period, Depends(deps.period)]) -> list[records.Sale]:
    """List sales with revenue and cost for the selected period."""
    return service.sales(period)
