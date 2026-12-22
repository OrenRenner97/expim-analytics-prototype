"""Provision an isolated PostgreSQL database and reseed each API test."""

import os
from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.core.config import get_settings
from app.main import create_app


@pytest.fixture(scope="session")
def database() -> Iterator[Config]:
    """Create a dedicated test database and migrate it once per session."""
    url = os.getenv("EXPIM_TEST_DATABASE_URL", "postgresql+psycopg://expim:expim@localhost:5432/expim_test")
    target = make_url(url)
    if not target.database or not target.database.endswith("_test") or target == make_url(get_settings().database_url):
        pytest.fail("Use a separate PostgreSQL database ending in _test")
    admin = create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as db:
        if not db.scalar(text("SELECT 1 FROM pg_database WHERE datname=:name"), {"name": target.database}):
            db.exec_driver_sql("CREATE DATABASE " + admin.dialect.identifier_preparer.quote(target.database))
    admin.dispose()
    config = Config("alembic.ini")
    config.attributes["configure_logger"] = False
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    with pytest.MonkeyPatch.context() as env:
        env.setenv("EXPIM_DATABASE_URL", url)
        env.setenv("EXPIM_SEED_ON_EMPTY", "true")
        get_settings.cache_clear()
        try:
            command.upgrade(config, "head")
            yield config
        finally:
            get_settings.cache_clear()


@pytest.fixture
def migrated(database: Config) -> Config:
    """Clear business facts without touching marketplace reference data."""
    get_settings.cache_clear()
    engine = create_engine(get_settings().database_url)
    with engine.begin() as db:
        db.execute(text("TRUNCATE raw_api_events, products RESTART IDENTITY CASCADE"))
    engine.dispose()
    return database


@pytest.fixture
def client(migrated: Config) -> Iterator[TestClient]:
    """Seed the database via the same lifespan used by Uvicorn."""
    with TestClient(create_app()) as http:
        yield http
