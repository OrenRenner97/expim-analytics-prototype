/**
 * Display formatting (ru-RU). The only place where numbers become strings:
 * amounts arrive in rubles and are never re-computed on the client.
 */
import { MARGIN_GOOD_PCT, MARGIN_WARN_PCT } from '../constants';
import type { IsoDate } from '../types';

const rub0 = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const rub2 = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const num = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

/** Placeholder for missing values. */
export const DASH = '—';

function isMissing(v: number | null | undefined): v is null | undefined {
  return v === null || v === undefined || Number.isNaN(v);
}

/** 6900 → «6 900 ₽», 1234.5 → «1 234,50 ₽». Kopecks are shown only when present. */
export function formatMoney(v: number | null | undefined): string {
  if (isMissing(v)) return DASH;
  const rounded = Math.round(v * 100) / 100;
  const fmt = Number.isInteger(rounded) ? rub0 : rub2;
  // Avoid «-0 ₽».
  return fmt.format(rounded === 0 ? 0 : rounded);
}

/** Like formatMoney but with an explicit sign, so a loss is not conveyed by colour alone. */
export function formatSignedMoney(v: number | null | undefined): string {
  if (isMissing(v)) return DASH;
  const s = formatMoney(Math.abs(v));
  if (Math.round(v * 100) === 0) return s;
  return v > 0 ? `+${s}` : `−${s}`;
}

/** Compact axis label: 1200 → «1,2 тыс. ₽». */
export function formatMoneyShort(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${num.format(v / 1_000_000)} млн ₽`;
  if (Math.abs(v) >= 1_000) return `${num.format(v / 1_000)} тыс. ₽`;
  return formatMoney(v);
}

/** 23.333 → «23,33 %», null → «—». */
export function formatPct(v: number | null | undefined): string {
  if (isMissing(v)) return DASH;
  const r = Math.round(v * 100) / 100;
  return `${r < 0 ? '−' : ''}${num.format(Math.abs(r))} %`;
}

/** 3 → «3 шт». */
export function formatQty(v: number): string {
  return `${num.format(v)} шт`;
}

/** «2026-12-05» → «05.12.2026». Unknown formats are returned unchanged. */
export function formatDate(iso: IsoDate | null | undefined): string {
  if (!iso) return DASH;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

/** Visual tone of a margin value. */
export type Tone = 'good' | 'warn' | 'bad' | 'none';

/** ≥ 20 % good, 10–20 % warn, < 10 % bad, missing → none. */
export function marginTone(m: number | null | undefined): Tone {
  if (isMissing(m)) return 'none';
  if (m >= MARGIN_GOOD_PCT) return 'good';
  if (m >= MARGIN_WARN_PCT) return 'warn';
  return 'bad';
}

/** Sign tone for profit amounts. */
export function profitTone(v: number | null | undefined): 'profit' | 'loss' | 'neutral' {
  if (isMissing(v) || Math.round(v * 100) === 0) return 'neutral';
  return v > 0 ? 'profit' : 'loss';
}

/** Share of a part in a total, rounded to whole percent; 0 when total is 0. */
export function sharePct(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0;
}
