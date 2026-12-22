/** Expose report data without coupling pages to the API client. */
import { getReport, type ReportOut } from '../api/analytics';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';
import { usePeriod } from './usePeriod';
import type { ReportGroup } from '../enums';
export type { ReportOut } from '../api/analytics';
export type UseReportResult = QueryResult<ReportOut[]>;
/** Keep each URL period in a separate cache entry. */
export function useReport(group: ReportGroup): UseReportResult {
  const { period } = usePeriod();
  return useData(queryKeys.report(group, period), (signal) => getReport(group, period, signal));
}
