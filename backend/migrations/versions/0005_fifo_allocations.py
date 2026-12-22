"""Derived data: FIFO allocations (sale <- purchase lot), rebuilt by the FIFO engine.

Revision ID: 0005
Revises: 0004
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "fifo_allocations",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("sale_id", sa.Integer(), sa.ForeignKey("sales.id", ondelete="CASCADE"), nullable=False),
        sa.Column("purchase_id", sa.Integer(), sa.ForeignKey("purchases.id", ondelete="CASCADE"), nullable=False),
        sa.Column("qty", sa.Integer(), nullable=False),
        sa.Column("unit_cost", sa.BigInteger(), nullable=False),
        sa.CheckConstraint("qty > 0", name="ck_alloc_qty_positive"),
    )
    op.create_index("ix_fifo_allocations_sale_id", "fifo_allocations", ["sale_id"])
    op.create_index("ix_fifo_allocations_purchase_id", "fifo_allocations", ["purchase_id"])


def downgrade() -> None:
    op.drop_index("ix_fifo_allocations_purchase_id", table_name="fifo_allocations")
    op.drop_index("ix_fifo_allocations_sale_id", table_name="fifo_allocations")
    op.drop_table("fifo_allocations")
