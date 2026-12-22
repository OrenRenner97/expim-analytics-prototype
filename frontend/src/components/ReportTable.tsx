/** P&L report by product or marketplace with a totals row taken from the server summary. */
import type { ReactNode } from 'react';
import { formatMoney, formatQty } from '../lib/format';
import { DataTable, type Column } from './DataTable';
import { MarginBadge } from './MarginBadge';
import { Money } from './Money';
import { TotalCell } from './TotalCell';

/** Minimal report row. */
export interface ReportTableRow {
  key: string;
  qty: number;
  revenue: number;
  cogs: number;
  expenses_total: number;
  profit: number;
  margin_pct: number | null;
}

/** Period totals (from /summary, never re-summed on the client). */
export interface ReportTotals {
  revenue: number;
  cogs: number;
  expenses: { total: number };
  profit: number;
  margin_pct: number | null;
}

/** Props of {@link ReportTable}. */
export interface ReportTableProps<T extends ReportTableRow> {
  rows: readonly T[];
  nameHeader: string;
  renderName: (row: T) => ReactNode;
  sortName: (row: T) => string;
  totals: ReportTotals;
}

/** Report table sorted by profit (best first). */
export function ReportTable<T extends ReportTableRow>({
  rows,
  nameHeader,
  renderName,
  sortName,
  totals,
}: ReportTableProps<T>) {
  const columns: Column<T>[] = [
    { key: 'name', header: nameHeader, render: renderName, sortValue: sortName },
    {
      key: 'qty',
      header: 'Продано',
      align: 'right',
      render: (r) => formatQty(r.qty),
      sortValue: (r) => r.qty,
    },
    {
      key: 'revenue',
      header: 'Выручка',
      align: 'right',
      render: (r) => formatMoney(r.revenue),
      sortValue: (r) => r.revenue,
    },
    {
      key: 'cogs',
      header: 'Себест.',
      align: 'right',
      render: (r) => formatMoney(r.cogs),
      sortValue: (r) => r.cogs,
    },
    {
      key: 'exp',
      header: 'Расходы',
      align: 'right',
      render: (r) => formatMoney(r.expenses_total),
      sortValue: (r) => r.expenses_total,
    },
    {
      key: 'profit',
      header: 'Прибыль',
      align: 'right',
      render: (r) => <Money value={r.profit} signed />,
      sortValue: (r) => r.profit,
    },
    {
      key: 'margin',
      header: 'Маржа',
      align: 'right',
      render: (r) => <MarginBadge value={r.margin_pct} />,
      sortValue: (r) => r.margin_pct,
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.key}
      caption={nameHeader}
      initialSort={{ key: 'profit', dir: 'desc' }}
      footer={
        <tr>
          <TotalCell align="left" colSpan={2}>
            Итого
          </TotalCell>
          <TotalCell>{formatMoney(totals.revenue)}</TotalCell>
          <TotalCell>{formatMoney(totals.cogs)}</TotalCell>
          <TotalCell>{formatMoney(totals.expenses.total)}</TotalCell>
          <TotalCell>
            <Money value={totals.profit} signed />
          </TotalCell>
          <TotalCell>
            <MarginBadge value={totals.margin_pct} />
          </TotalCell>
        </tr>
      }
    />
  );
}
