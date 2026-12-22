/** Reconcile every cached period after createPurchase changes the ledger. */
import { createPurchase, type PurchaseRequest, type PurchaseOut } from '../api/purchases';
import { useWrite, type MutationResult } from './useData';
export type { PurchaseRequest, PurchaseOut } from '../api/purchases';

export type UseCreatePurchaseResult = MutationResult<PurchaseRequest, PurchaseOut>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useCreatePurchase(): UseCreatePurchaseResult {
  return useWrite<PurchaseRequest, PurchaseOut>(createPurchase);
}
