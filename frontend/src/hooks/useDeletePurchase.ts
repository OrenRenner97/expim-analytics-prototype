/** Reconcile every cached period after deletePurchase changes the ledger. */
import { deletePurchase } from '../api/purchases';
import { useWrite, type MutationResult } from './useData';

export type UseDeletePurchaseResult = MutationResult<number, void>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useDeletePurchase(): UseDeletePurchaseResult {
  return useWrite<number, void>(deletePurchase);
}
