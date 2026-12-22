from datetime import date

import pytest

from app.business import records as r
from app.business.inventory import FifoEngine
from app.core.exceptions import InsufficientStockError


def test_fifo_partial_lot_and_tie_break_by_id() -> None:
    lots = [r.Movement(2, 1, date(2026, 12, 1), 4, 900), r.Movement(1, 1, date(2026, 12, 1), 1, 800)]
    sales = [r.Movement(2, 1, date(2026, 12, 2), 1, 0), r.Movement(1, 1, date(2026, 12, 2), 2, 0)]
    assert FifoEngine().allocate(lots, sales) == [
        r.Allocation(1, 1, 1, 800),
        r.Allocation(1, 2, 1, 900),
        r.Allocation(2, 2, 1, 900),
    ]


@pytest.mark.parametrize(
    "lot",
    [
        r.Movement(1, 2, date(2026, 12, 1), 2, 100),
        r.Movement(1, 1, date(2026, 12, 3), 2, 100),
        r.Movement(1, 1, date(2026, 12, 1), 1, 100),
    ],
)
def test_fifo_unavailable_stock_raises(lot: r.Movement) -> None:
    with pytest.raises(InsufficientStockError):
        FifoEngine().allocate([lot], [r.Movement(1, 1, date(2026, 12, 2), 2, 0)])


def test_fifo_backdated_lot_changes_cost() -> None:
    sale = r.Movement(1, 1, date(2026, 12, 5), 1, 0)
    lots = [r.Movement(1, 1, date(2026, 12, 4), 1, 100)]
    engine = FifoEngine()
    assert engine.allocate(lots, [sale])[0].unit_cost == 100
    lots.append(r.Movement(2, 1, date(2026, 12, 1), 1, 70))
    assert engine.allocate(lots, [sale])[0].unit_cost == 70
