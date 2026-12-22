"""Enumerations for closed value sets (no magic strings in code)."""

from enum import StrEnum


class MarketplaceCode(StrEnum):
    """Supported sales channels."""

    OZON = "ozon"
    WB = "wb"


class ExpenseType(StrEnum):
    """Marketplace expense categories."""

    COMMISSION = "commission"
    LOGISTICS = "logistics"
    ADS = "ads"
    STORAGE = "storage"
    OTHER = "other"


class OperationSource(StrEnum):
    """Origin of a fact row."""

    MANUAL = "manual"
    SEED = "seed"
    OZON_API = "ozon_api"
    WB_API = "wb_api"


class ReportGroup(StrEnum):
    """Grouping dimension for the P&L report."""

    PRODUCT = "product"
    MARKETPLACE = "marketplace"
    PRODUCT_MARKETPLACE = "product_marketplace"


class ErrorCode(StrEnum):
    """Machine-readable error codes; part of the public API contract."""

    PRODUCT_NOT_FOUND = "PRODUCT_NOT_FOUND"
    SALE_NOT_FOUND = "SALE_NOT_FOUND"
    PURCHASE_NOT_FOUND = "PURCHASE_NOT_FOUND"
    MARKETPLACE_NOT_FOUND = "MARKETPLACE_NOT_FOUND"
    LOT_ALREADY_ALLOCATED = "LOT_ALREADY_ALLOCATED"
    INSUFFICIENT_STOCK = "INSUFFICIENT_STOCK"
    VALIDATION_ERROR = "VALIDATION_ERROR"
    CONFLICT = "CONFLICT"
    INTERNAL_ERROR = "INTERNAL_ERROR"
