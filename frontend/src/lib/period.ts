/** Period presets and the URL encoding of the period (?from=&to=) so a view can be shared by link. */
import { DECEMBER_PERIOD, LAST_DAYS_WINDOW, URL_PARAM } from '../constants';
import { PERIOD_PRESET_LABEL, PeriodPreset } from '../enums';
import type { IsoDate, Period } from '../types';
import { addDays, isIsoDate } from './dates';
import { formatDate } from './format';

/** Reads a period from URL params; invalid dates are ignored, reversed bounds are swapped. */
export function periodFromParams(params: URLSearchParams): Period {
  const from = params.get(URL_PARAM.FROM);
  const to = params.get(URL_PARAM.TO);
  return normalizePeriod({ from: isIsoDate(from) ? from : undefined, to: isIsoDate(to) ? to : undefined });
}

/** Ensures from ≤ to and drops empty bounds. */
export function normalizePeriod(p: Period): Period {
  const from = p.from || undefined;
  const to = p.to || undefined;
  if (from && to && from > to) return { from: to, to: from };
  const out: Period = {};
  if (from) out.from = from;
  if (to) out.to = to;
  return out;
}

/** Writes the period into a copy of the params (other params are kept). */
export function applyPeriodToParams(params: URLSearchParams, p: Period): URLSearchParams {
  const next = new URLSearchParams(params);
  const n = normalizePeriod(p);
  if (n.from) next.set(URL_PARAM.FROM, n.from);
  else next.delete(URL_PARAM.FROM);
  if (n.to) next.set(URL_PARAM.TO, n.to);
  else next.delete(URL_PARAM.TO);
  return next;
}

/** Bound-by-bound equality; undefined and empty mean the same. */
export function isSamePeriod(a: Period, b: Period): boolean {
  return (a.from ?? '') === (b.from ?? '') && (a.to ?? '') === (b.to ?? '');
}

/** A preset button in the period filter. */
export interface PresetOption {
  id: PeriodPreset;
  label: string;
  hint?: string;
  period: Period;
}

/**
 * "Last 7 days" is anchored on the latest operation date rather than today:
 * otherwise a dataset that ended a few weeks ago would show an empty dashboard.
 */
export function buildPresets(anchor: IsoDate): PresetOption[] {
  return [
    { id: PeriodPreset.ALL, label: PERIOD_PRESET_LABEL.all, period: {} },
    { id: PeriodPreset.DECEMBER, label: PERIOD_PRESET_LABEL.december, period: DECEMBER_PERIOD },
    {
      id: PeriodPreset.LAST_7_DAYS,
      label: PERIOD_PRESET_LABEL.last7,
      hint: `${LAST_DAYS_WINDOW} дней по ${formatDate(anchor)} — дату последней операции`,
      period: { from: addDays(anchor, -(LAST_DAYS_WINDOW - 1)), to: anchor },
    },
  ];
}

/** Human-readable period, e.g. «за 01.12.2026 — 07.12.2026» or «за весь период». */
export function periodLabel(p: Period): string {
  if (!p.from && !p.to) return 'за весь период';
  if (p.from && !p.to) return `с ${formatDate(p.from)}`;
  if (!p.from && p.to) return `по ${formatDate(p.to)}`;
  return `за ${formatDate(p.from)} — ${formatDate(p.to)}`;
}
