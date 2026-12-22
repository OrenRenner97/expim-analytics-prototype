"""Catalog: products, marketplaces and per-marketplace product identifiers.

Revision ID: 0001
Revises:
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("sku", sa.String(64), nullable=False, unique=True),
        sa.Column("name", sa.String(255), nullable=False),
    )
    op.create_table(
        "marketplaces",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("code", sa.String(16), nullable=False, unique=True),
        sa.Column("name", sa.String(64), nullable=False),
    )
    op.create_table(
        "product_marketplace_ids",
        sa.Column("marketplace_id", sa.Integer(), sa.ForeignKey("marketplaces.id"), primary_key=True),
        sa.Column("external_id", sa.String(64), primary_key=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
    )
    op.create_index("ix_product_marketplace_ids_product_id", "product_marketplace_ids", ["product_id"])


def downgrade() -> None:
    op.drop_index("ix_product_marketplace_ids_product_id", table_name="product_marketplace_ids")
    op.drop_table("product_marketplace_ids")
    op.drop_table("marketplaces")
    op.drop_table("products")
