import { describe, expect, it } from 'vitest';
import {
  formatDate,
  formatMoney,
  formatMoneyShort,
  formatPct,
  formatQty,
  formatSignedMoney,
  marginTone,
  profitTone,
  sharePct,
} from './format';

// Intl uses narrow no-break spaces; normalise them for readable expectations.
const n = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('formatMoney', () => {
  it('formats whole rubles without kopecks', () => expect(n(formatMoney(6900))).toBe('6 900 ₽'));
  it('keeps kopecks when present', () => expect(n(formatMoney(1234.5))).toBe('1 234,50 ₽'));
  it('never prints negative zero', () => expect(n(formatMoney(-0.001))).toBe('0 ₽'));
  it('shows a dash for missing values', () => {
    expect(formatMoney(null)).toBe('—');
    expect(formatMoney(undefined)).toBe('—');
    expect(formatMoney(Number.NaN)).toBe('—');
  });
});

describe('formatSignedMoney', () => {
  it('adds plus for profit', () => expect(n(formatSignedMoney(1610))).toBe('+1 610 ₽'));
  it('adds a real minus for loss', () => expect(n(formatSignedMoney(-200))).toBe('−200 ₽'));
  it('has no sign for zero', () => expect(n(formatSignedMoney(0))).toBe('0 ₽'));
  it('shows a dash for missing values', () => expect(formatSignedMoney(null)).toBe('—'));
});

describe('formatMoneyShort', () => {
  it('uses millions', () => expect(n(formatMoneyShort(2_500_000))).toBe('2,5 млн ₽'));
  it('uses thousands', () => expect(n(formatMoneyShort(1200))).toBe('1,2 тыс. ₽'));
  it('falls back to full format below a thousand', () => expect(n(formatMoneyShort(300))).toBe('300 ₽'));
});

describe('formatPct', () => {
  it('rounds to two decimals with a comma', () => expect(n(formatPct(23.3333))).toBe('23,33 %'));
  it('uses a real minus', () => expect(n(formatPct(-5))).toBe('−5 %'));
  it('shows a dash when revenue is zero (null margin)', () => expect(formatPct(null)).toBe('—'));
});

describe('formatQty / formatDate', () => {
  it('formats quantities', () => expect(formatQty(3)).toBe('3 шт'));
  it('formats ISO dates as DD.MM.YYYY', () => expect(formatDate('2026-12-05')).toBe('05.12.2026'));
  it('returns unknown formats unchanged', () => expect(formatDate('05/12')).toBe('05/12'));
  it('shows a dash for empty dates', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('')).toBe('—');
  });
});

describe('tones', () => {
  it('maps margin to good / warn / bad / none', () => {
    expect(marginTone(31.67)).toBe('good');
    expect(marginTone(20)).toBe('good');
    expect(marginTone(13.33)).toBe('warn');
    expect(marginTone(9.99)).toBe('bad');
    expect(marginTone(null)).toBe('none');
  });
  it('maps profit sign', () => {
    expect(profitTone(10)).toBe('profit');
    expect(profitTone(-10)).toBe('loss');
    expect(profitTone(0.001)).toBe('neutral');
    expect(profitTone(undefined)).toBe('neutral');
  });
  it('computes shares safely', () => {
    expect(sharePct(690, 1290)).toBe(53);
    expect(sharePct(5, 0)).toBe(0);
  });
});
