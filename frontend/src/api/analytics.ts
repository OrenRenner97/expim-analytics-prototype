/** Wire contract for analytics under the shared versioned API prefix. */
import { request } from './client';
import type { ReportGroup, MarketplaceCode } from '../enums';
import type { Period, Rubles, IsoDate } from '../types';
export interface ExpensesOut {
  commission: Rubles;
  logistics: Rubles;
  ads: Rubles;
  total: Rubles;
}
export interface PeriodOut {
  from: IsoDate | null;
  to: IsoDate | null;
}
export interface SummaryOut {
  revenue: Rubles;
  cogs: Rubles;
  expenses: ExpensesOut;
  profit: Rubles;
  margin_pct: number | null;
  stock_value: Rubles;
  stock_qty: number;
  sales_count: number;
  period: PeriodOut;
}
export interface ReportOut {
  key: string;
  product_id: number | null;
  product_name: string | null;
  marketplace_code: MarketplaceCode | null;
  marketplace_name: string | null;
  qty: number;
  revenue: Rubles;
  cogs: Rubles;
  commission: Rubles;
  logistics: Rubles;
  ads: Rubles;
  expenses_total: Rubles;
  profit: Rubles;
  margin_pct: number | null;
}
/** Request closing stock and P&L from one database snapshot. */
export function getSummary(period: Period, signal?: AbortSignal) {
  return request<SummaryOut>('/summary', { period, signal });
}
/** Let the server calculate grouped margins without rounding individual sales. */
export function getReport(group: ReportGroup, period: Period, signal?: AbortSignal) {
  return request<ReportOut[]>('/report', { period, group, signal });
}
