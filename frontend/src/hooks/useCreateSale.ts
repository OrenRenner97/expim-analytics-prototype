/** Reconcile every cached period after createSale changes the ledger. */
import { createSale, type SaleRequest, type DetailOut } from '../api/sales';
import { useWrite, type MutationResult } from './useData';
export type { SaleRequest, DetailOut } from '../api/sales';

export type UseCreateSaleResult = MutationResult<SaleRequest, DetailOut>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useCreateSale(): UseCreateSaleResult {
  return useWrite<SaleRequest, DetailOut>(createSale);
}
