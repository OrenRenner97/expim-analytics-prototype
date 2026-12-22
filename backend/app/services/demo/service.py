"""Transactional use cases for demo."""

from app.business.demo import Demo
from app.services.common import Service, handle_business_errors


class DemoService(Service[Demo]):
    """Coordinate demo operations within a request transaction."""

    @handle_business_errors
    def reset(self, only_empty: bool = False) -> None:
        """Restore the demonstration catalog and ledger."""
        with self.transaction(True):
            self.logic.reset(only_empty)
