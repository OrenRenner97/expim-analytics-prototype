/** Pivots flat product×marketplace report rows into a matrix for display (no recalculation). */

/** Minimal shape of a product×marketplace report row. */
export interface MatrixSourceRow {
  product_id?: number | null;
  product_name?: string | null;
  marketplace_code?: string | null;
  marketplace_name?: string | null;
}

/** Pivoted matrix: unique rows/columns in first-seen order and a cell lookup. */
export interface Matrix<T> {
  products: { id: string; name: string }[];
  marketplaces: { code: string; name: string }[];
  cell: (productId: string, marketplaceCode: string) => T | undefined;
}

/** Builds the matrix; rows without a product or marketplace are skipped. */
export function pivotMatrix<T extends MatrixSourceRow>(rows: readonly T[]): Matrix<T> {
  const products = new Map<string, string>();
  const marketplaces = new Map<string, string>();
  const cells = new Map<string, T>();
  for (const r of rows) {
    const mp = r.marketplace_code;
    const productKey = r.product_id ?? r.product_name;
    if (mp === undefined || mp === null || productKey === undefined || productKey === null) continue;
    const pid = String(productKey);
    if (!products.has(pid)) products.set(pid, r.product_name ?? pid);
    if (!marketplaces.has(mp)) marketplaces.set(mp, r.marketplace_name ?? mp);
    cells.set(`${pid}|${mp}`, r);
  }
  return {
    products: [...products].map(([id, name]) => ({ id, name })),
    marketplaces: [...marketplaces].map(([code, name]) => ({ code, name })),
    cell: (p, m) => cells.get(`${p}|${m}`),
  };
}
