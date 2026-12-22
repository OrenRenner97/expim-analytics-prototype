"""Sales domain: sales, returns and marketplace expenses.

Revision ID: 0004
Revises: 0003
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "sales",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("marketplace_id", sa.Integer(), sa.ForeignKey("marketplaces.id"), nullable=False),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("qty", sa.Integer(), nullable=False),
        sa.Column("unit_price", sa.BigInteger(), nullable=False),
        sa.Column("external_id", sa.String(64), nullable=True),
        sa.Column("source", sa.String(16), nullable=False, server_default="manual"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("qty > 0", name="ck_sales_qty_positive"),
        sa.CheckConstraint("unit_price >= 0", name="ck_sales_price_non_negative"),
        sa.UniqueConstraint("marketplace_id", "external_id", name="uq_sales_marketplace_external"),
    )
    op.create_index("ix_sales_date", "sales", ["date"])
    op.create_index("ix_sales_product_date", "sales", ["product_id", "date"])
    op.create_table(
        "returns",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("sale_id", sa.Integer(), sa.ForeignKey("sales.id", ondelete="CASCADE"), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("qty", sa.Integer(), nullable=False),
        sa.Column("external_id", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("qty > 0", name="ck_returns_qty_positive"),
    )
    op.create_index("ix_returns_sale_id", "returns", ["sale_id"])
    op.create_table(
        "expenses",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("sale_id", sa.Integer(), sa.ForeignKey("sales.id", ondelete="CASCADE"), nullable=True),
        sa.Column("marketplace_id", sa.Integer(), sa.ForeignKey("marketplaces.id"), nullable=False),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=True),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column("type", sa.String(16), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("external_id", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("type IN ('commission','logistics','ads','storage','other')", name="ck_expenses_type"),
        sa.UniqueConstraint("marketplace_id", "external_id", name="uq_expenses_marketplace_external"),
    )
    op.create_index("ix_expenses_sale_id", "expenses", ["sale_id"])


def downgrade() -> None:
    op.drop_index("ix_expenses_sale_id", table_name="expenses")
    op.drop_table("expenses")
    op.drop_index("ix_returns_sale_id", table_name="returns")
    op.drop_table("returns")
    op.drop_index("ix_sales_product_date", table_name="sales")
    op.drop_index("ix_sales_date", table_name="sales")
    op.drop_table("sales")
