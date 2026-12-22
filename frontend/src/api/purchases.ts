/** Wire contract for purchases under the shared versioned API prefix. */
import { request } from './client';
import type { Period, Rubles, IsoDate } from '../types';
export interface PurchaseRequest {
  product_id: number;
  date: IsoDate;
  qty: number;
  unit_cost: Rubles;
}
export interface PurchaseOut extends PurchaseRequest {
  id: number;
  product_name: string;
  total: Rubles;
  remaining_qty: number;
  remaining_value: Rubles;
}
/** Include closing quantities from the server even for partially consumed lots. */
export function getPurchases(period: Period, signal?: AbortSignal) {
  return request<PurchaseOut[]>('/purchases', { period, signal });
}
/** Use the returned balance because backdated purchases can already be allocated. */
export function createPurchase(body: PurchaseRequest, signal?: AbortSignal) {
  return request<PurchaseOut>('/purchases', { method: 'POST', body, signal });
}
/** Let the database transaction enforce the allocated-lot constraint. */
export function deletePurchase(id: number, signal?: AbortSignal) {
  return request<void>('/purchases/' + id, { method: 'DELETE', signal });
}
