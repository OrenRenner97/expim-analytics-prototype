/** FIFO allocation of one sale across purchase lots. */
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { DataTable } from './DataTable';
import { TotalCell } from './TotalCell';

/** One lot slice. */
export interface AllocationRow {
  purchase_id: number;
  purchase_date: string;
  qty: number;
  unit_cost: number;
  amount: number;
}

/** Props of {@link AllocationsTable}. */
export interface AllocationsTableProps {
  rows: readonly AllocationRow[];
  cogs: number;
}

/** Lots consumed by a sale, earliest first, with the resulting cost of goods sold. */
export function AllocationsTable({ rows, cogs }: AllocationsTableProps) {
  return (
    <DataTable
      caption="Списание по партиям"
      rows={rows}
      rowKey={(a) => `${a.purchase_id}-${a.qty}-${a.amount}`}
      columns={[
        {
          key: 'lot',
          header: 'Партия',
          render: (a) => `№ ${a.purchase_id} от ${formatDate(a.purchase_date)}`,
        },
        { key: 'qty', header: 'Списано', align: 'right', render: (a) => formatQty(a.qty) },
        { key: 'cost', header: 'Цена партии', align: 'right', render: (a) => formatMoney(a.unit_cost) },
        { key: 'amount', header: 'Сумма', align: 'right', render: (a) => formatMoney(a.amount) },
      ]}
      footer={
        <tr>
          <TotalCell align="left" colSpan={3}>
            Себестоимость
          </TotalCell>
          <TotalCell>{formatMoney(cogs)}</TotalCell>
        </tr>
      }
    />
  );
}
