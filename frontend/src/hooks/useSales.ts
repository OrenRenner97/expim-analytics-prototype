/** Expose sales data without coupling pages to the API client. */
import { getSales, type SaleOut } from '../api/sales';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';
import type { Period } from '../types';
import { usePeriod } from './usePeriod';

export type { SaleOut } from '../api/sales';
export type UseSalesResult = QueryResult<SaleOut[]>;
/** Keep each URL period in a separate cache entry. */
export function useSales(override?: Period): UseSalesResult {
  const { period: active } = usePeriod();
  const period = override ?? active;
  return useData(queryKeys.sales(period), (signal) => getSales(period, signal));
}
