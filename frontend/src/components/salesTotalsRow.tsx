/** Totals row for SalesTable; values come from /summary so the client never re-sums money. */
import type { ReactNode } from 'react';
import { formatMoney, formatQty } from '../lib/format';
import { MarginBadge } from './MarginBadge';
import { Money } from './Money';
import { TotalCell } from './TotalCell';

/** Period totals for the sales views. */
export interface SalesTotals {
  revenue: number;
  cogs: number;
  expenses: { commission: number; logistics: number; ads: number; total: number };
  profit: number;
  margin_pct: number | null;
  qty?: number;
}

function cellFor(key: string, t: SalesTotals): ReactNode | undefined {
  switch (key) {
    case 'qty':
      return t.qty === undefined ? undefined : formatQty(t.qty);
    case 'revenue':
      return formatMoney(t.revenue);
    case 'cogs':
      return formatMoney(t.cogs);
    case 'commission':
      return formatMoney(t.expenses.commission);
    case 'logistics':
      return formatMoney(t.expenses.logistics);
    case 'ads':
      return formatMoney(t.expenses.ads);
    case 'exp':
      return formatMoney(t.expenses.total);
    case 'profit':
      return <Money value={t.profit} signed />;
    case 'margin':
      return <MarginBadge value={t.margin_pct} />;
    default:
      return undefined;
  }
}

/** Builds the <tr>: leading descriptive columns collapse into one «Итого» cell. */
export function saleTotalsRow(columns: readonly string[], totals: SalesTotals): ReactNode {
  const firstValue = columns.findIndex((k) => cellFor(k, totals) !== undefined);
  const lead = firstValue < 0 ? columns.length : firstValue;
  return (
    <tr>
      <TotalCell align="left" colSpan={lead}>
        Итого
      </TotalCell>
      {columns.slice(lead).map((k) => (
        <TotalCell key={k}>{cellFor(k, totals)}</TotalCell>
      ))}
    </tr>
  );
}
