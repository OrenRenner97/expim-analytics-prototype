/** Wire contract for integrations under the shared versioned API prefix. */
import { request } from './client';
import type { MarketplaceCode } from '../enums';
export interface SyncOut {
  received: number;
  inserted: number;
  updated: number;
  skipped: number;
}
/** Keep external credentials and reconciliation on the server. */
export function sync(code: MarketplaceCode, signal?: AbortSignal) {
  return request<SyncOut>('/integrations/' + code + '/sync', { method: 'POST', signal });
}
