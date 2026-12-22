/** Wire contract for stock under the shared versioned API prefix. */
import { request } from './client';
import type { Period, Rubles, IsoDate } from '../types';
export interface LotOut {
  purchase_id: number;
  date: IsoDate;
  remaining_qty: number;
  unit_cost: Rubles;
  value: Rubles;
}
export interface StockOut {
  product_id: number;
  product_name: string;
  qty: number;
  value: Rubles;
  avg_cost: Rubles | null;
  lots: LotOut[];
}
/** Include purchases before the lower bound in the closing stock. */
export function getStock(period: Period, signal?: AbortSignal) {
  return request<StockOut[]>('/stock', { period, signal });
}
