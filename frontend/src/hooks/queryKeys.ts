/** All server data shares one prefix because FIFO replay can change every period. */
import type { Period } from '../types';
import type { ReportGroup } from '../enums';
const root = ['expim'] as const;
export const queryKeys = {
  all: root,
  summary: (period: Period) => [...root, 'summary', period] as const,
  report: (group: ReportGroup, period: Period) => [...root, 'report', group, period] as const,
  sales: (period: Period) => [...root, 'sales', period] as const,
  sale: (id: number | null | undefined) => [...root, 'sale', id] as const,
  purchases: (period: Period) => [...root, 'purchases', period] as const,
  stock: (period: Period) => [...root, 'stock', period] as const,
  products: [...root, 'products'] as const,
  marketplaces: [...root, 'marketplaces'] as const,
};
