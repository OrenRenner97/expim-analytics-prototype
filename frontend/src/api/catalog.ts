/** Wire contract for catalog under the shared versioned API prefix. */
import { request } from './client';
import type { MarketplaceCode } from '../enums';
export interface ExternalIdsOut {
  ozon: string;
  wb: string;
}
export interface ProductOut {
  id: number;
  sku: string;
  name: string;
  external_ids: ExternalIdsOut;
}
export interface MarketplaceOut {
  id: number;
  code: MarketplaceCode;
  name: string;
}
/** Resolve product choices independently of sales in the current period. */
export function getProducts(signal?: AbortSignal) {
  return request<ProductOut[]>('/products', { signal });
}
/** Channel identifiers are assigned by the database. */
export function getMarketplaces(signal?: AbortSignal) {
  return request<MarketplaceOut[]>('/marketplaces', { signal });
}
