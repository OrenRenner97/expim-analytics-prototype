"""Data migration: reference rows for supported marketplaces (Ozon, Wildberries).

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

MARKETPLACES = sa.table("marketplaces", sa.column("code", sa.String), sa.column("name", sa.String))


def upgrade() -> None:
    op.bulk_insert(MARKETPLACES, [{"code": "ozon", "name": "Ozon"}, {"code": "wb", "name": "Wildberries"}])


def downgrade() -> None:
    op.execute(MARKETPLACES.delete().where(MARKETPLACES.c.code.in_(["ozon", "wb"])))
