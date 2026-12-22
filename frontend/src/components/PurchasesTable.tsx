/** Purchase lots with what is left of each after FIFO. */
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { Button } from './Button';
import { DataTable } from './DataTable';

/** Minimal purchase row. */
export interface PurchasesTableRow {
  id: number;
  date: string;
  product_name: string;
  qty: number;
  unit_cost: number;
  total: number;
  remaining_qty: number;
  remaining_value: number;
}

/** Props of {@link PurchasesTable}. */
export interface PurchasesTableProps {
  rows: readonly PurchasesTableRow[];
  onDelete: (row: PurchasesTableRow) => void;
  deletingId?: number | null;
}

/** Purchases table with a delete action per lot. */
export function PurchasesTable({ rows, onDelete, deletingId }: PurchasesTableProps) {
  return (
    <DataTable
      caption="Поступления"
      rows={rows}
      rowKey={(p) => p.id}
      initialSort={{ key: 'date', dir: 'desc' }}
      columns={[
        { key: 'date', header: 'Дата', render: (p) => formatDate(p.date), sortValue: (p) => p.date },
        { key: 'product', header: 'Товар', render: (p) => p.product_name, sortValue: (p) => p.product_name },
        {
          key: 'qty',
          header: 'Кол-во',
          align: 'right',
          render: (p) => formatQty(p.qty),
          sortValue: (p) => p.qty,
        },
        {
          key: 'cost',
          header: 'Цена за шт.',
          align: 'right',
          render: (p) => formatMoney(p.unit_cost),
          sortValue: (p) => p.unit_cost,
        },
        {
          key: 'total',
          header: 'Сумма',
          align: 'right',
          render: (p) => formatMoney(p.total),
          sortValue: (p) => p.total,
        },
        {
          key: 'rem',
          header: 'Остаток партии',
          align: 'right',
          render: (p) => (p.remaining_qty === 0 ? 'израсходована' : formatQty(p.remaining_qty)),
          sortValue: (p) => p.remaining_qty,
        },
        {
          key: 'remv',
          header: 'Стоимость остатка',
          align: 'right',
          render: (p) => formatMoney(p.remaining_value),
          sortValue: (p) => p.remaining_value,
        },
        {
          key: 'actions',
          header: '',
          align: 'right',
          render: (p) => (
            <Button
              variant="danger"
              onClick={() => onDelete(p)}
              disabled={deletingId === p.id}
              aria-label={`Удалить поступление № ${p.id}: ${p.product_name} от ${formatDate(p.date)}`}
            >
              Удалить
            </Button>
          ),
        },
      ]}
    />
  );
}
