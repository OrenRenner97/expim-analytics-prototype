/**
 * Closed value sets. Mirrors backend/app/core/enums.py — keep both in sync.
 * Declared as `as const` objects (not TS enums) so values stay plain strings on the wire.
 */

/** Supported sales channels. */
export const MarketplaceCode = { OZON: 'ozon', WB: 'wb' } as const;
export type MarketplaceCode = (typeof MarketplaceCode)[keyof typeof MarketplaceCode];

/** Marketplace expense categories. */
export const ExpenseType = {
  COMMISSION: 'commission',
  LOGISTICS: 'logistics',
  ADS: 'ads',
  STORAGE: 'storage',
  OTHER: 'other',
} as const;
export type ExpenseType = (typeof ExpenseType)[keyof typeof ExpenseType];

/** Expense types that the summary/report endpoints break out as separate columns. */
export const REPORTED_EXPENSE_TYPES = [
  ExpenseType.COMMISSION,
  ExpenseType.LOGISTICS,
  ExpenseType.ADS,
] as const;
export type ReportedExpenseType = (typeof REPORTED_EXPENSE_TYPES)[number];

/** Grouping dimension for the P&L report. */
export const ReportGroup = {
  PRODUCT: 'product',
  MARKETPLACE: 'marketplace',
  PRODUCT_MARKETPLACE: 'product_marketplace',
} as const;
export type ReportGroup = (typeof ReportGroup)[keyof typeof ReportGroup];

/** Machine-readable error codes from the API contract, plus client-side transport codes. */
export const ErrorCode = {
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  SALE_NOT_FOUND: 'SALE_NOT_FOUND',
  PURCHASE_NOT_FOUND: 'PURCHASE_NOT_FOUND',
  MARKETPLACE_NOT_FOUND: 'MARKETPLACE_NOT_FOUND',
  LOT_ALREADY_ALLOCATED: 'LOT_ALREADY_ALLOCATED',
  INSUFFICIENT_STOCK: 'INSUFFICIENT_STOCK',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  // Client-only: no response or an unrecognised error body.
  NETWORK_ERROR: 'NETWORK_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNKNOWN: 'UNKNOWN',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Dashboard KPI tiles; each one has its own drill-down. */
export const KpiId = {
  REVENUE: 'revenue',
  COGS: 'cogs',
  EXPENSES: 'expenses',
  PROFIT: 'profit',
  MARGIN: 'margin',
  STOCK: 'stock',
} as const;
export type KpiId = (typeof KpiId)[keyof typeof KpiId];

/** Period presets in the header filter. */
export const PeriodPreset = { ALL: 'all', DECEMBER: 'december', LAST_7_DAYS: 'last7' } as const;
export type PeriodPreset = (typeof PeriodPreset)[keyof typeof PeriodPreset];

/** UI labels for expense types. */
export const EXPENSE_TYPE_LABEL: Record<ExpenseType, string> = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  ads: 'Реклама',
  storage: 'Хранение',
  other: 'Прочее',
};

/** UI labels for marketplaces (the API also returns names; this is the fallback). */
export const MARKETPLACE_LABEL: Record<MarketplaceCode, string> = {
  ozon: 'Ozon',
  wb: 'Wildberries',
};

/** UI labels for KPI tiles. */
export const KPI_LABEL: Record<KpiId, string> = {
  revenue: 'Выручка',
  cogs: 'Себестоимость FIFO',
  expenses: 'Расходы МП',
  profit: 'Прибыль',
  margin: 'Маржа',
  stock: 'Деньги в остатках',
};

/** UI labels for period presets. */
export const PERIOD_PRESET_LABEL: Record<PeriodPreset, string> = {
  all: 'Весь период',
  december: 'Декабрь',
  last7: 'Последние 7 дней',
};

const MARKETPLACE_CODES: readonly string[] = Object.values(MarketplaceCode);
const KPI_IDS: readonly string[] = Object.values(KpiId);
const ERROR_CODES: readonly string[] = Object.values(ErrorCode);

/** Narrows an arbitrary string (URL param, form value) to a marketplace code. */
export function isMarketplaceCode(v: unknown): v is MarketplaceCode {
  return typeof v === 'string' && MARKETPLACE_CODES.includes(v);
}

/** Narrows an arbitrary string to a KPI id. */
export function isKpiId(v: unknown): v is KpiId {
  return typeof v === 'string' && KPI_IDS.includes(v);
}

/** Narrows an arbitrary string to a known error code. */
export function isErrorCode(v: unknown): v is ErrorCode {
  return typeof v === 'string' && ERROR_CODES.includes(v);
}

const EXPENSE_TYPES: readonly string[] = Object.values(ExpenseType);

/** Narrows an arbitrary string to an expense type. */
export function isExpenseType(v: unknown): v is ExpenseType {
  return typeof v === 'string' && EXPENSE_TYPES.includes(v);
}
