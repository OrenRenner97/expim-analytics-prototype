"""Request-scoped dependency graph and transaction boundaries."""

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import date
from typing import Annotated

from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from fastapi import Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.adapters.analytics import SqlAnalyticsAdapter
from app.adapters.catalog import SqlCatalogAdapter
from app.adapters.demo import SqlDemoAdapter
from app.adapters.integrations import SqlIntegrationsAdapter
from app.adapters.inventory import SqlInventoryAdapter
from app.adapters.sales import SqlSalesAdapter
from app.business.analytics import Analytics
from app.business.catalog import Catalog
from app.business.demo import Demo
from app.business.integrations import Integrations
from app.business.inventory import FifoEngine, Inventory
from app.business.sales import Sales
from app.connectors.db.engine import DatabaseConnector, get_database_connector
from app.connectors.files import JsonFileConnector
from app.connectors.marketplace import FileMockMarketplaceConnector
from app.core.config import PROJECT_ROOT, Settings, get_settings
from app.core.constants import FIFO_REBUILD_LOCK_ID
from app.core.enums import ErrorCode
from app.core.exceptions import ValidationError
from app.services import records
from app.services.analytics import AnalyticsService
from app.services.catalog import CatalogService
from app.services.demo import DemoService
from app.services.integrations import IntegrationsService
from app.services.inventory import InventoryService
from app.services.sales import SalesService


class Dependencies:
    """Build domain components sharing a single database session."""

    def __init__(self, db: Session, settings: Settings) -> None:
        self.db = db
        self.catalog = Catalog(SqlCatalogAdapter(db))
        lots = SqlInventoryAdapter(db)
        transactions = SqlSalesAdapter(db)
        self.inventory = Inventory(lots, self.catalog, FifoEngine())
        self.analytics = Analytics(SqlAnalyticsAdapter(db, settings), self.inventory)
        self.sales = Sales(transactions, self.analytics, self.catalog, self.inventory)
        self.integrations = Integrations(
            SqlIntegrationsAdapter(db, FileMockMarketplaceConnector(settings.mock_api_dir)),
            transactions,
            self.catalog,
            self.inventory,
        )
        self.demo = Demo(
            SqlDemoAdapter(db, JsonFileConnector(settings.demo_data_path)),
            lots,
            transactions,
            self.catalog,
            self.inventory,
        )

    @contextmanager
    def transaction(self, write: bool) -> Iterator[None]:
        """Serialize writers before reading stock and keep reads on one snapshot."""
        with self.db.begin():
            if write:
                self.db.execute(text("SELECT pg_advisory_xact_lock(:lock_id)"), {"lock_id": FIFO_REBUILD_LOCK_ID})
            else:
                self.db.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"))
            yield


def connector(settings: Annotated[Settings, Depends(get_settings)]) -> DatabaseConnector:
    """Reuse the connection pool for the configured database."""
    return get_database_connector(settings.database_url, settings.db_pool_size, settings.db_statement_timeout_ms)


def dependencies(
    db: Annotated[DatabaseConnector, Depends(connector)], settings: Annotated[Settings, Depends(get_settings)]
) -> Iterator[Dependencies]:
    """Keep the request session open through the service call."""
    with db.session() as session:
        yield Dependencies(session, settings)


def period(start: Annotated[date | None, Query(alias="from")] = None, to: date | None = None) -> records.Period:
    """Parse inclusive date bounds and reject a reversed interval."""
    if start and to and start > to:
        raise HTTPException(422, ValidationError("Начало периода позже окончания", ErrorCode.VALIDATION_ERROR))
    return records.Period(start, to)


def seed(settings: Settings) -> None:
    """Populate a new installation only when its catalog is empty."""
    with connector(settings).session() as db:
        demo(Dependencies(db, settings)).reset(only_empty=True)


def ready(db: Annotated[DatabaseConnector, Depends(connector)]) -> bool:
    """Check database connectivity and the current Alembic revision."""
    if not db.ping():
        return False
    with db.session() as session:
        config = Config()
        config.set_main_option("script_location", str(PROJECT_ROOT / "migrations"))
        head = ScriptDirectory.from_config(config).get_current_head()
        return head is not None and MigrationContext.configure(session.connection()).get_current_revision() == head


def catalog(deps: Annotated[Dependencies, Depends(dependencies)]) -> CatalogService:
    """Bind the catalog service to this request."""
    return CatalogService(deps.catalog, deps.transaction)


def inventory(deps: Annotated[Dependencies, Depends(dependencies)]) -> InventoryService:
    """Bind the inventory service to this request."""
    return InventoryService(deps.inventory, deps.transaction)


def sales(deps: Annotated[Dependencies, Depends(dependencies)]) -> SalesService:
    """Bind the sales service to this request."""
    return SalesService(deps.sales, deps.transaction)


def analytics(deps: Annotated[Dependencies, Depends(dependencies)]) -> AnalyticsService:
    """Bind the analytics service to this request."""
    return AnalyticsService(deps.analytics, deps.transaction)


def demo(deps: Annotated[Dependencies, Depends(dependencies)]) -> DemoService:
    """Bind the demo service to this request."""
    return DemoService(deps.demo, deps.transaction)


def integrations(deps: Annotated[Dependencies, Depends(dependencies)]) -> IntegrationsService:
    """Bind the integrations service to this request."""
    return IntegrationsService(deps.integrations, deps.transaction)
