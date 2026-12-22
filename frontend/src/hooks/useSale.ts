/** Expose sale data without coupling pages to the API client. */
import { getSale, type DetailOut } from '../api/sales';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';

export type { DetailOut, SplitOut, ExpenseOut, SaleOut } from '../api/sales';
export type UseSaleResult = QueryResult<DetailOut>;
/** Avoid loading a detail while the sale drawer is closed. */
export function useSale(id: number | null | undefined): UseSaleResult {
  return useData(
    queryKeys.sale(id),
    typeof id === 'number' && Number.isSafeInteger(id) && id > 0
      ? (signal) => getSale(id, signal)
      : undefined,
  );
}
