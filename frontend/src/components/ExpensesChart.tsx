/** Expense structure by marketplace: stacked bars (commission / logistics / ads) plus totals with shares. */
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EXPENSE_TYPE_LABEL, REPORTED_EXPENSE_TYPES, type ReportedExpenseType } from '../enums';
import { formatMoney, formatMoneyShort, sharePct } from '../lib/format';
import s from './Chart.module.css';

/** Minimal marketplace report row. */
export interface ExpensesChartRow {
  marketplace_name: string | null;
  marketplace_code: string | null;
  commission: number;
  logistics: number;
  ads: number;
}

/** Props of {@link ExpensesChart}. */
export interface ExpensesChartProps {
  rows: readonly ExpensesChartRow[];
  totals: Record<ReportedExpenseType, number> & { total: number };
}

const SERIES_COLOR: Record<ReportedExpenseType, string> = {
  commission: 'var(--color-chart-commission)',
  logistics: 'var(--color-chart-logistics)',
  ads: 'var(--color-chart-ads)',
};

/** Stacked expense chart. */
export function ExpensesChart({ rows, totals }: ExpensesChartProps) {
  const data = rows.map((r) => ({ ...r, name: r.marketplace_name ?? r.marketplace_code ?? '—' }));
  return (
    <>
      <div className={s.box} role="img" aria-label="Структура расходов по площадкам">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="var(--color-chart-grid)" vertical={false} />
            <XAxis dataKey="name" tickLine={false} />
            <YAxis tickFormatter={formatMoneyShort} width={72} tickLine={false} axisLine={false} />
            <Tooltip formatter={(v) => formatMoney(Number(v))} />
            <Legend />
            {REPORTED_EXPENSE_TYPES.map((t) => (
              <Bar key={t} dataKey={t} name={EXPENSE_TYPE_LABEL[t]} stackId="e" fill={SERIES_COLOR[t]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className={s.chips} aria-label="Итого по статьям">
        {REPORTED_EXPENSE_TYPES.map((t) => (
          <li key={t} className={s.chip}>
            <span className={`${s.dot} ${s[t]}`} aria-hidden="true" />
            {EXPENSE_TYPE_LABEL[t]}: <b>{formatMoney(totals[t])}</b> ({sharePct(totals[t], totals.total)} %)
          </li>
        ))}
      </ul>
    </>
  );
}
