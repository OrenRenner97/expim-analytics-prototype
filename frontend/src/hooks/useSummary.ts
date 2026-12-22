/** Expose summary data without coupling pages to the API client. */
import { getSummary, type SummaryOut } from '../api/analytics';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';
import { usePeriod } from './usePeriod';

export type { SummaryOut, PeriodOut, ExpensesOut } from '../api/analytics';
export type UseSummaryResult = QueryResult<SummaryOut>;
/** Keep each URL period in a separate cache entry. */
export function useSummary(): UseSummaryResult {
  const { period } = usePeriod();
  return useData(queryKeys.summary(period), (signal) => getSummary(period, signal));
}
