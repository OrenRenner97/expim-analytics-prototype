from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text


def test_migrations_round_trip_restores_catalog(migrated: Config) -> None:
    engine = create_engine(migrated.get_main_option("sqlalchemy.url"))
    original = sorted(inspect(engine).get_table_names())
    command.downgrade(migrated, "base")
    assert not set(sorted(inspect(engine).get_table_names())) - {"alembic_version"}
    command.upgrade(migrated, "head")
    assert sorted(inspect(engine).get_table_names()) == original
    with engine.connect() as db:
        assert db.scalars(text("SELECT code FROM marketplaces ORDER BY code")).all() == ["ozon", "wb"]
    engine.dispose()
