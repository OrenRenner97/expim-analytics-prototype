/** Expose products data without coupling pages to the API client. */
import { getProducts, type ProductOut } from '../api/catalog';
import { queryKeys } from './queryKeys';
import { useData, type QueryResult } from './useData';

export type { ProductOut, ExternalIdsOut } from '../api/catalog';
export type UseProductsResult = QueryResult<ProductOut[]>;
/** Share the catalog between all period filters. */
export function useProducts(): UseProductsResult {
  return useData(queryKeys.products, getProducts);
}
