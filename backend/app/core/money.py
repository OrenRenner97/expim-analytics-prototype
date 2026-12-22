"""Money conversion helpers: kopecks inside the system, rubles only at the API boundary."""

from decimal import ROUND_HALF_UP, Decimal

from app.core.constants import KOPECKS_PER_RUBLE, MARGIN_DECIMALS, PERCENT
from app.core.types import Kopecks


def to_rubles(amount: Kopecks) -> float:
    """Convert kopecks to rubles for API output.

    Args:
        amount: Amount in kopecks.

    Returns:
        Amount in rubles with two decimal places.
    """
    return float(Decimal(amount) / KOPECKS_PER_RUBLE)


def to_kopecks(amount: Decimal | float | int) -> Kopecks:
    """Convert a ruble amount from user input to kopecks, rounding half up.

    Args:
        amount: Amount in rubles.

    Returns:
        Amount in kopecks.
    """
    value = (Decimal(str(amount)) * KOPECKS_PER_RUBLE).quantize(Decimal(1), rounding=ROUND_HALF_UP)
    return int(value)


def margin_pct(profit: Kopecks, revenue: Kopecks) -> float | None:
    """Compute margin percentage (profit / revenue * 100).

    Args:
        profit: Profit in kopecks.
        revenue: Revenue in kopecks.

    Returns:
        Margin rounded to two decimals, or None when revenue is zero.
    """
    if revenue == 0:
        return None
    ratio = Decimal(profit) * PERCENT / Decimal(revenue)
    return float(ratio.quantize(Decimal(1).scaleb(-MARGIN_DECIMALS), rounding=ROUND_HALF_UP))
