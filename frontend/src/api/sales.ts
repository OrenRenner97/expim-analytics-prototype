/** Wire contract for sales under the shared versioned API prefix. */
import { request } from './client';
import type { ExpenseType, MarketplaceCode } from '../enums';
import type { Period, Rubles, IsoDate } from '../types';
import type { ExpensesOut } from './analytics';
export interface SaleRequest {
  product_id: number;
  marketplace_code: MarketplaceCode;
  date: IsoDate;
  qty: number;
  unit_price: Rubles;
  commission?: Rubles;
  logistics?: Rubles;
  ads?: Rubles;
}
export interface SaleOut {
  id: number;
  date: IsoDate;
  marketplace_code: MarketplaceCode;
  marketplace_name: string;
  product_id: number;
  product_name: string;
  qty: number;
  unit_price: Rubles;
  revenue: Rubles;
  cogs: Rubles;
  expenses: ExpensesOut;
  profit: Rubles;
  margin_pct: number | null;
}
export interface SplitOut {
  purchase_id: number;
  purchase_date: IsoDate;
  qty: number;
  unit_cost: Rubles;
  amount: Rubles;
}
export interface ExpenseOut {
  id: number;
  type: ExpenseType;
  amount: Rubles;
}
export interface DetailOut extends SaleOut {
  allocations: SplitOut[];
  expense_items: ExpenseOut[];
}
/** Restrict sales by date without truncating the underlying FIFO history. */
export function getSales(period: Period, signal?: AbortSignal) {
  return request<SaleOut[]>('/sales', { period, signal });
}
/** Allow direct links to historical allocations independently of the filter. */
export function getSale(id: number, signal?: AbortSignal) {
  return request<DetailOut>('/sales/' + id, { signal });
}
/** Submit expenses with the sale so they commit atomically. */
export function createSale(body: SaleRequest, signal?: AbortSignal) {
  return request<DetailOut>('/sales', { method: 'POST', body, signal });
}
/** Wait for the server to replay FIFO before refreshing balances. */
export function deleteSale(id: number, signal?: AbortSignal) {
  return request<void>('/sales/' + id, { method: 'DELETE', signal });
}
