/** Reconcile every cached period after sync changes the ledger. */
import { sync, type SyncOut } from '../api/integrations';
import { useWrite, type MutationResult } from './useData';
export type { SyncOut } from '../api/integrations';
import type { MarketplaceCode } from '../enums';
export type UseSyncResult = MutationResult<void, SyncOut>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useSync(code: MarketplaceCode): UseSyncResult {
  return useWrite<void, SyncOut>(() => sync(code));
}
