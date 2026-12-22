"""Deterministic FIFO replay over immutable stock movements."""

from collections import defaultdict, deque

from app.adapters.records import Allocation, Movement
from app.core.base import Loggable
from app.core.exceptions import InsufficientStockError


class FifoEngine(Loggable):
    """Allocate stock in chronological order independently of persistence."""

    def allocate(self, purchases: list[Movement], sales: list[Movement]) -> list[Allocation]:
        """Replay operations in date and identifier order, without mutating inputs.

        Raises:
            InsufficientStockError: A sale exceeds available stock on its date.
        """
        queues: dict[int, deque[tuple[Movement, int]]] = defaultdict(deque)
        for lot in sorted(purchases, key=lambda movement: (movement.date, movement.id)):
            queues[lot.product_id].append((lot, lot.qty))
        result = []
        for sale in sorted(sales, key=lambda movement: (movement.date, movement.id)):
            queue = queues[sale.product_id]
            needed = sale.qty
            while needed:
                if not queue or queue[0][0].date > sale.date:
                    self._log.warning("Stock shortage sale=%s missing=%s", sale.id, needed)
                    raise InsufficientStockError(
                        f"Недостаточно товара «{sale.product_name}» на {sale.date:%d.%m.%Y}: "
                        f"нужно {sale.qty} шт., доступно {sale.qty-needed} шт."
                    )
                lot, left = queue.popleft()
                taken = min(left, needed)
                result.append(Allocation(sale.id, lot.id, taken, lot.unit_cost))
                needed -= taken
                if left > taken:
                    queue.appendleft((lot, left - taken))
        return result
