/** Reconcile every cached period after deleteSale changes the ledger. */
import { deleteSale } from '../api/sales';
import { useWrite, type MutationResult } from './useData';

export type UseDeleteSaleResult = MutationResult<number, void>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useDeleteSale(): UseDeleteSaleResult {
  return useWrite<number, void>(deleteSale);
}
