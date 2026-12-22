/** "Where did the profit of this sale come from": revenue − FIFO cost − marketplace expenses. */
import { EXPENSE_TYPE_LABEL, isExpenseType } from '../enums';
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { AllocationsTable, type AllocationRow } from './AllocationsTable';
import s from './Breakdown.module.css';
import { DataTable } from './DataTable';
import { EmptyState } from './EmptyState';
import { Formula } from './Formula';
import { MarginBadge } from './MarginBadge';
import { Money } from './Money';
import { TotalCell } from './TotalCell';

/** Minimal sale detail shape. */
export interface SaleBreakdownData {
  date: string;
  marketplace_name: string;
  product_name: string;
  qty: number;
  unit_price: number;
  revenue: number;
  cogs: number;
  expenses: { total: number };
  profit: number;
  margin_pct: number | null;
  allocations: readonly AllocationRow[];
  expense_items: readonly { id: number; type: string; amount: number }[];
}

/** Props of {@link SaleBreakdown}. */
export interface SaleBreakdownProps {
  sale: SaleBreakdownData;
}

/** Sale P&L with FIFO lots and expense lines. */
export function SaleBreakdown({ sale: d }: SaleBreakdownProps) {
  return (
    <>
      <div className={s.meta}>
        <span>
          Товар: <b>{d.product_name}</b>
        </span>
        <span>
          Дата: <b>{formatDate(d.date)}</b>
        </span>
        <span>
          Площадка: <b>{d.marketplace_name}</b>
        </span>
        <span>
          <b>{formatQty(d.qty)}</b> × <b>{formatMoney(d.unit_price)}</b>
        </span>
      </div>
      <Formula
        headline={
          <>
            Прибыль: <Money value={d.profit} signed /> <MarginBadge value={d.margin_pct} />
          </>
        }
      >
        = выручка <b>{formatMoney(d.revenue)}</b> − себестоимость <b>{formatMoney(d.cogs)}</b> − расходы{' '}
        <b>{formatMoney(d.expenses.total)}</b>
      </Formula>

      <h3 className={s.section}>Себестоимость: списание по партиям (FIFO)</h3>
      <AllocationsTable rows={d.allocations} cogs={d.cogs} />

      <h3 className={s.section}>Расходы маркетплейса</h3>
      {d.expense_items.length === 0 ? (
        <EmptyState text="По этой продаже расходов нет." />
      ) : (
        <DataTable
          caption="Расходы маркетплейса"
          rows={d.expense_items}
          rowKey={(i) => i.id}
          columns={[
            {
              key: 'type',
              header: 'Статья',
              render: (i) => (isExpenseType(i.type) ? EXPENSE_TYPE_LABEL[i.type] : i.type),
            },
            { key: 'amount', header: 'Сумма', align: 'right', render: (i) => formatMoney(i.amount) },
          ]}
          footer={
            <tr>
              <TotalCell align="left">Итого расходы</TotalCell>
              <TotalCell>{formatMoney(d.expenses.total)}</TotalCell>
            </tr>
          }
        />
      )}
    </>
  );
}
