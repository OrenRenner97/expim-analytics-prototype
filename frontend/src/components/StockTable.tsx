/** Money frozen in inventory: one row per remaining lot, grouped by product, with totals. */
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { DataTable } from './DataTable';
import { TotalCell } from './TotalCell';

/** Minimal stock item. */
export interface StockTableItem {
  product_id: number;
  product_name: string;
  qty: number;
  value: number;
  lots: readonly {
    purchase_id: number;
    date: string;
    remaining_qty: number;
    unit_cost: number;
    value: number;
  }[];
}

/** Props of {@link StockTable}. */
export interface StockTableProps {
  items: readonly StockTableItem[];
  totalQty: number;
  totalValue: number;
}

/** Stock by lot. Totals come from /summary. */
export function StockTable({ items, totalQty, totalValue }: StockTableProps) {
  const lots = items.flatMap((it) => it.lots.map((l) => ({ ...l, product_name: it.product_name })));
  return (
    <DataTable
      caption="Остатки по партиям"
      rows={lots}
      rowKey={(l) => l.purchase_id}
      initialSort={{ key: 'value', dir: 'desc' }}
      columns={[
        { key: 'product', header: 'Товар', render: (l) => l.product_name, sortValue: (l) => l.product_name },
        {
          key: 'lot',
          header: 'Партия',
          render: (l) => `№ ${l.purchase_id} от ${formatDate(l.date)}`,
          sortValue: (l) => l.date,
        },
        {
          key: 'qty',
          header: 'Остаток',
          align: 'right',
          render: (l) => formatQty(l.remaining_qty),
          sortValue: (l) => l.remaining_qty,
        },
        {
          key: 'cost',
          header: 'Цена закупки',
          align: 'right',
          render: (l) => formatMoney(l.unit_cost),
          sortValue: (l) => l.unit_cost,
        },
        {
          key: 'value',
          header: 'Стоимость',
          align: 'right',
          render: (l) => formatMoney(l.value),
          sortValue: (l) => l.value,
        },
      ]}
      footer={
        <tr>
          <TotalCell align="left" colSpan={2}>
            Итого
          </TotalCell>
          <TotalCell>{formatQty(totalQty)}</TotalCell>
          <TotalCell />
          <TotalCell>{formatMoney(totalValue)}</TotalCell>
        </tr>
      }
    />
  );
}
