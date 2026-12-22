/** Expose marketplaces data without coupling pages to the API client. */
import { getMarketplaces, type MarketplaceOut } from '../api/catalog';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';

export type { MarketplaceOut } from '../api/catalog';
export type UseMarketplacesResult = QueryResult<MarketplaceOut[]>;
/** Share the catalog between all period filters. */
export function useMarketplaces(): UseMarketplacesResult {
  return useData(queryKeys.marketplaces, getMarketplaces);
}
