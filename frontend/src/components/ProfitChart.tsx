/** Profit by product, sorted best first; losses are red and below the zero line. */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoneyShort, formatSignedMoney } from '../lib/format';
import s from './Chart.module.css';

/** Minimal product report row. */
export interface ProfitChartRow {
  key: string;
  product_name: string | null;
  profit: number;
}

/** Props of {@link ProfitChart}. */
export interface ProfitChartProps {
  rows: readonly ProfitChartRow[];
}

/** Bar chart of profit per product. */
export function ProfitChart({ rows }: ProfitChartProps) {
  const data = [...rows]
    .sort((a, b) => b.profit - a.profit)
    .map((r) => ({ key: r.key, name: r.product_name ?? r.key, profit: r.profit }));
  return (
    <div className={s.box} role="img" aria-label="Прибыль по товарам">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-chart-grid)" vertical={false} />
          <XAxis dataKey="name" tickLine={false} />
          <YAxis tickFormatter={formatMoneyShort} width={72} tickLine={false} axisLine={false} />
          <ReferenceLine y={0} stroke="var(--color-line-strong)" />
          <Tooltip formatter={(v) => [formatSignedMoney(Number(v)), 'Прибыль']} />
          <Bar dataKey="profit" name="Прибыль">
            {data.map((d) => (
              <Cell key={d.key} fill={d.profit >= 0 ? 'var(--color-profit)' : 'var(--color-loss)'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
