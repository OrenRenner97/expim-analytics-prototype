"""Application configuration loaded from environment (prefix ``EXPIM_``)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[2]
"""Backend service root (directory containing ``app/``, ``sql/``, ``migrations/``)."""


class Settings(BaseSettings):
    """Single source of truth for runtime configuration."""

    model_config = SettingsConfigDict(env_prefix="EXPIM_", env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://expim:expim@localhost:5432/expim"
    db_pool_size: int = 5
    db_statement_timeout_ms: int = 30_000
    log_level: str = "INFO"
    seed_on_empty: bool = True
    report_sql_path: Path = PROJECT_ROOT / "sql" / "report.sql"
    mock_api_dir: Path = PROJECT_ROOT / "app" / "mock_api"
    demo_data_path: Path = PROJECT_ROOT / "app" / "mock_api" / "demo_seed.json"


@lru_cache
def get_settings() -> Settings:
    """Return the cached Settings instance (created once per process)."""
    return Settings()
