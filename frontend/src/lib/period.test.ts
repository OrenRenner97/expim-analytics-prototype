import { describe, expect, it } from 'vitest';
import { addDays, isIsoDate, maxDate, toIsoDate } from './dates';
import {
  applyPeriodToParams,
  buildPresets,
  isSamePeriod,
  normalizePeriod,
  periodFromParams,
  periodLabel,
} from './period';

describe('dates', () => {
  it('validates ISO dates including calendar overflow', () => {
    expect(isIsoDate('2026-12-31')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('31.12.2026')).toBe(false);
    expect(isIsoDate(null)).toBe(false);
  });
  it('shifts across month boundaries', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDays('2026-12-07', -6)).toBe('2026-12-01');
  });
  it('formats Date in local time', () => expect(toIsoDate(new Date(2026, 11, 5))).toBe('2026-12-05'));
  it('finds the latest date', () => {
    expect(maxDate(['2026-12-05', '2026-12-07', '2026-12-01'])).toBe('2026-12-07');
    expect(maxDate([])).toBeUndefined();
  });
});

describe('period URL encoding', () => {
  it('reads valid bounds and ignores garbage', () => {
    expect(periodFromParams(new URLSearchParams('from=2026-12-01&to=bad'))).toEqual({ from: '2026-12-01' });
  });
  it('swaps reversed bounds', () => {
    expect(normalizePeriod({ from: '2026-12-31', to: '2026-12-01' })).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });
  it('drops empty bounds', () => expect(normalizePeriod({ from: '', to: undefined })).toEqual({}));
  it('writes and clears params while keeping others', () => {
    const base = new URLSearchParams('sale=3&from=2026-01-01');
    const set = applyPeriodToParams(base, { from: '2026-12-01', to: '2026-12-31' });
    expect(set.toString()).toBe('sale=3&from=2026-12-01&to=2026-12-31');
    expect(applyPeriodToParams(set, {}).toString()).toBe('sale=3');
  });
  it('compares periods treating undefined as empty', () => {
    expect(isSamePeriod({}, { from: undefined })).toBe(true);
    expect(isSamePeriod({ from: '2026-12-01' }, {})).toBe(false);
  });
});

describe('presets and labels', () => {
  it('anchors the last-7-days preset on the given date', () => {
    const [all, dec, last7] = buildPresets('2026-12-07');
    expect(all?.period).toEqual({});
    expect(dec?.period).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(last7?.period).toEqual({ from: '2026-12-01', to: '2026-12-07' });
  });
  it('describes every bound combination', () => {
    expect(periodLabel({})).toBe('за весь период');
    expect(periodLabel({ from: '2026-12-01' })).toBe('с 01.12.2026');
    expect(periodLabel({ to: '2026-12-07' })).toBe('по 07.12.2026');
    expect(periodLabel({ from: '2026-12-01', to: '2026-12-07' })).toBe('за 01.12.2026 — 07.12.2026');
  });
});
