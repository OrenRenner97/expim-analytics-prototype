/** Expose purchases data without coupling pages to the API client. */
import { getPurchases, type PurchaseOut } from '../api/purchases';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';
import type { Period } from '../types';
import { usePeriod } from './usePeriod';

export type { PurchaseOut } from '../api/purchases';
export type UsePurchasesResult = QueryResult<PurchaseOut[]>;
/** Keep each URL period in a separate cache entry. */
export function usePurchases(override?: Period): UsePurchasesResult {
  const { period: active } = usePeriod();
  const period = override ?? active;
  return useData(queryKeys.purchases(period), (signal) => getPurchases(period, signal));
}
