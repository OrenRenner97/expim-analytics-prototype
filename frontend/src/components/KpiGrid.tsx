/** Six owner KPIs in a responsive grid (2 columns on phones, 6 on desktop). */
import { KPI_LABEL, KpiId } from '../enums';
import { formatMoney, formatPct, formatQty, formatSignedMoney, profitTone } from '../lib/format';
import { KpiTile } from './KpiTile';
import s from './KpiTile.module.css';

/** Minimal summary shape the grid needs. */
export interface KpiSummary {
  revenue: number;
  cogs: number;
  expenses: { total: number };
  profit: number;
  margin_pct: number | null;
  stock_value: number;
  stock_qty: number;
  sales_count: number;
}

/** Props of {@link KpiGrid}. */
export interface KpiGridProps {
  summary: KpiSummary;
  onOpen: (id: KpiId) => void;
}

/** KPI tiles. Profit/margin carry a sign so a loss is visible without colour. */
export function KpiGrid({ summary: s0, onOpen }: KpiGridProps) {
  const pt = profitTone(s0.profit);
  const profitToneTile = pt === 'loss' ? 'loss' : 'profit';
  const tiles = [
    { id: KpiId.REVENUE, value: formatMoney(s0.revenue), hint: `${s0.sales_count} продаж` },
    { id: KpiId.COGS, value: formatMoney(s0.cogs), hint: 'по партиям, метод FIFO' },
    { id: KpiId.EXPENSES, value: formatMoney(s0.expenses.total), hint: 'комиссия, логистика, реклама' },
    {
      id: KpiId.PROFIT,
      value: formatSignedMoney(s0.profit),
      hint: pt === 'loss' ? 'убыток за период' : 'выручка − себестоимость − расходы',
      tone: profitToneTile,
    },
    { id: KpiId.MARGIN, value: formatPct(s0.margin_pct), hint: 'прибыль / выручка', tone: profitToneTile },
    {
      id: KpiId.STOCK,
      value: formatMoney(s0.stock_value),
      hint: `${formatQty(s0.stock_qty)} на складе`,
      tone: 'stock',
    },
  ] as const;

  return (
    <div className={s.grid}>
      {tiles.map((t) => (
        <KpiTile
          key={t.id}
          label={KPI_LABEL[t.id]}
          value={t.value}
          hint={t.hint}
          tone={'tone' in t ? t.tone : 'default'}
          onOpen={() => onOpen(t.id)}
        />
      ))}
    </div>
  );
}
