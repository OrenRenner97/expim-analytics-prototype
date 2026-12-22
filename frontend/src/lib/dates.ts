/** Calendar helpers on ISO dates; local time, no time-of-day. */
import type { IsoDate } from '../types';

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a syntactically valid and existing calendar date. */
export function isIsoDate(v: unknown): v is IsoDate {
  if (typeof v !== 'string' || !ISO_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00`);
  return !Number.isNaN(d.getTime()) && toIsoDate(d) === v;
}

/** Date → «YYYY-MM-DD» in local time. */
export function toIsoDate(d: Date): IsoDate {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Shifts an ISO date by a number of days (negative goes back). */
export function addDays(iso: IsoDate, days: number): IsoDate {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/** Latest date in a list, or undefined for an empty list. ISO strings sort lexicographically. */
export function maxDate(dates: readonly IsoDate[]): IsoDate | undefined {
  let max: IsoDate | undefined;
  for (const d of dates) if (max === undefined || d > max) max = d;
  return max;
}
