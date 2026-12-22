"""Inventory: purchases (goods receipts = FIFO lots).

Revision ID: 0003
Revises: 0002
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "purchases",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("qty", sa.Integer(), nullable=False),
        sa.Column("unit_cost", sa.BigInteger(), nullable=False),
        sa.Column("supplier", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("qty > 0", name="ck_purchases_qty_positive"),
        sa.CheckConstraint("unit_cost >= 0", name="ck_purchases_cost_non_negative"),
    )
    op.create_index("ix_purchases_product_date", "purchases", ["product_id", "date", "id"])


def downgrade() -> None:
    op.drop_index("ix_purchases_product_date", table_name="purchases")
    op.drop_table("purchases")
