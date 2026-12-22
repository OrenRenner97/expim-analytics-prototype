"""Type aliases shared across layers."""

from typing import TypeAlias

Kopecks: TypeAlias = int
"""Money amount in kopecks (1 RUB = 100). All internal money math uses this type."""

ProductId: TypeAlias = int
MarketplaceId: TypeAlias = int
PurchaseId: TypeAlias = int
SaleId: TypeAlias = int
