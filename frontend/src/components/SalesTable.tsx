/**
 * Sales list in several "views": the Sales tab and each KPI drill-down show the columns
 * that explain that particular number.
 */
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { DataTable, type Column } from './DataTable';
import { MarginBadge } from './MarginBadge';
import { MarketplaceBadge } from './MarketplaceBadge';
import { Money } from './Money';
import { saleTotalsRow, type SalesTotals } from './salesTotalsRow';

/** Minimal sale row. */
export interface SalesTableRow {
  id: number;
  date: string;
  marketplace_code: string;
  marketplace_name: string;
  product_name: string;
  qty: number;
  unit_price: number;
  revenue: number;
  cogs: number;
  expenses: { commission: number; logistics: number; ads: number; total: number };
  profit: number;
  margin_pct: number | null;
}

/** Which columns to show. */
export type SalesView = 'full' | 'revenue' | 'expenses' | 'profit' | 'cogs';

/** Props of {@link SalesTable}. */
export interface SalesTableProps {
  rows: readonly SalesTableRow[];
  view: SalesView;
  onOpen: (id: number) => void;
  totals?: SalesTotals;
}

type C = Column<SalesTableRow>;
const right = 'right' as const;
const COL: Record<string, C> = {
  date: { key: 'date', header: 'Дата', render: (r) => formatDate(r.date), sortValue: (r) => r.date },
  mp: {
    key: 'mp',
    header: 'Площадка',
    render: (r) => <MarketplaceBadge code={r.marketplace_code} name={r.marketplace_name} />,
    sortValue: (r) => r.marketplace_name,
  },
  product: {
    key: 'product',
    header: 'Товар',
    render: (r) => r.product_name,
    sortValue: (r) => r.product_name,
  },
  qty: {
    key: 'qty',
    header: 'Кол-во',
    align: right,
    render: (r) => formatQty(r.qty),
    sortValue: (r) => r.qty,
  },
  price: {
    key: 'price',
    header: 'Цена',
    align: right,
    render: (r) => formatMoney(r.unit_price),
    sortValue: (r) => r.unit_price,
  },
  revenue: {
    key: 'revenue',
    header: 'Выручка',
    align: right,
    render: (r) => formatMoney(r.revenue),
    sortValue: (r) => r.revenue,
  },
  cogs: {
    key: 'cogs',
    header: 'Себест.',
    align: right,
    render: (r) => formatMoney(r.cogs),
    sortValue: (r) => r.cogs,
  },
  commission: {
    key: 'commission',
    header: 'Комиссия',
    align: right,
    render: (r) => formatMoney(r.expenses.commission),
    sortValue: (r) => r.expenses.commission,
  },
  logistics: {
    key: 'logistics',
    header: 'Логистика',
    align: right,
    render: (r) => formatMoney(r.expenses.logistics),
    sortValue: (r) => r.expenses.logistics,
  },
  ads: {
    key: 'ads',
    header: 'Реклама',
    align: right,
    render: (r) => formatMoney(r.expenses.ads),
    sortValue: (r) => r.expenses.ads,
  },
  exp: {
    key: 'exp',
    header: 'Расходы',
    align: right,
    render: (r) => formatMoney(r.expenses.total),
    sortValue: (r) => r.expenses.total,
  },
  profit: {
    key: 'profit',
    header: 'Прибыль',
    align: right,
    render: (r) => <Money value={r.profit} signed />,
    sortValue: (r) => r.profit,
  },
  margin: {
    key: 'margin',
    header: 'Маржа',
    align: right,
    render: (r) => <MarginBadge value={r.margin_pct} />,
    sortValue: (r) => r.margin_pct,
  },
};

const VIEW_COLUMNS: Record<SalesView, readonly string[]> = {
  full: ['date', 'mp', 'product', 'qty', 'price', 'revenue', 'cogs', 'exp', 'profit', 'margin'],
  revenue: ['date', 'product', 'mp', 'qty', 'price', 'revenue'],
  expenses: ['date', 'product', 'mp', 'commission', 'logistics', 'ads', 'exp'],
  profit: ['date', 'product', 'mp', 'revenue', 'cogs', 'exp', 'profit', 'margin'],
  cogs: ['date', 'product', 'mp', 'qty', 'cogs'],
};

/** Sales table; the first cell opens the sale breakdown. */
export function SalesTable({ rows, view, onOpen, totals }: SalesTableProps) {
  const columns = VIEW_COLUMNS[view].flatMap((k) => (COL[k] ? [COL[k]] : []));
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.id}
      caption="Продажи"
      onRowOpen={(r) => onOpen(r.id)}
      rowOpenLabel={(r) => `Открыть продажу № ${r.id}: ${r.product_name}, ${formatDate(r.date)}`}
      footer={totals ? saleTotalsRow(VIEW_COLUMNS[view], totals) : undefined}
    />
  );
}
