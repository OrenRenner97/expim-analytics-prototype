/** Expose stock data without coupling pages to the API client. */
import { getStock, type StockOut } from '../api/stock';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';
import { usePeriod } from './usePeriod';

export type { StockOut, LotOut } from '../api/stock';
export type UseStockResult = QueryResult<StockOut[]>;
/** Keep each URL period in a separate cache entry. */
export function useStock(): UseStockResult {
  const { period } = usePeriod();
  return useData(queryKeys.stock(period), (signal) => getStock(period, signal));
}
