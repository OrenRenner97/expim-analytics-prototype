"""Engine (connection pool) and per-request session factory for PostgreSQL."""

from collections.abc import Iterator
from contextlib import contextmanager
from functools import lru_cache

from sqlalchemy import Engine, create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.base import Loggable
from app.core.exceptions import DatabaseError


class DatabaseConnector(Loggable):
    """Owns the engine (connection pool) and hands out short-lived sessions."""

    def __init__(self, database_url: str, pool_size: int = 5, statement_timeout_ms: int = 30_000) -> None:
        """Create the pooled engine.

        Args:
            database_url: SQLAlchemy URL, e.g. ``postgresql+psycopg://user:pass@host:5432/db``.
            pool_size: Number of persistent connections in the pool.
            statement_timeout_ms: Server-side statement timeout; long transactions are aborted.
        """
        self.engine: Engine = create_engine(
            database_url,
            pool_size=pool_size,
            pool_pre_ping=True,
            connect_args={"options": f"-c statement_timeout={statement_timeout_ms}"},
        )
        self._factory = sessionmaker(bind=self.engine, expire_on_commit=False)

    @contextmanager
    def session(self) -> Iterator[Session]:
        """Yield a session that is always closed; the caller controls commit/rollback.

        Raises:
            DatabaseError: If the driver fails.
        """
        session = self._factory()
        try:
            yield session
        except SQLAlchemyError as exc:
            session.rollback()
            self._log.error("database error: %s", exc)
            raise DatabaseError(str(exc)) from exc
        finally:
            session.close()

    def ping(self) -> bool:
        """Return True when the database answers a trivial query."""
        try:
            with self.engine.connect() as conn:
                conn.execute(text("SELECT 1"))
        except SQLAlchemyError:
            return False
        return True


@lru_cache
def get_database_connector(
    database_url: str, pool_size: int = 5, statement_timeout_ms: int = 30_000
) -> DatabaseConnector:
    """Return one connector (pool) per database URL for the process lifetime."""
    return DatabaseConnector(database_url, pool_size, statement_timeout_ms)
