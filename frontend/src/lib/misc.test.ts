import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../enums';
import { isRecord, readString } from './guards';
import { pivotMatrix } from './matrix';
import { ERROR_MESSAGE, fieldErrors, userMessage } from './messages';
import { compareValues, nextSort, sortBy } from './sort';

describe('messages', () => {
  it('prefers the server text for business-rule errors', () => {
    expect(userMessage(ErrorCode.INSUFFICIENT_STOCK, 'Не хватает 3 шт')).toBe('Не хватает 3 шт');
  });
  it('hides server text for technical errors', () => {
    expect(userMessage(ErrorCode.INTERNAL_ERROR, 'Traceback...')).toBe(ERROR_MESSAGE.INTERNAL_ERROR);
  });
  it('falls back to the generic text when the server sent none', () => {
    expect(userMessage(ErrorCode.LOT_ALREADY_ALLOCATED)).toBe(ERROR_MESSAGE.LOT_ALREADY_ALLOCATED);
  });
  it('reads contract and FastAPI-style field details', () => {
    const details = [
      { field: 'qty', message: 'Слишком много' },
      { loc: ['body', 'date'], msg: 'Неверная дата' },
      'junk',
    ];
    expect(fieldErrors(ErrorCode.VALIDATION_ERROR, details, 'x')).toEqual({
      qty: 'Слишком много',
      date: 'Неверная дата',
    });
  });
  it('attaches stock shortage to the quantity field', () => {
    expect(fieldErrors(ErrorCode.INSUFFICIENT_STOCK, [], 'Не хватает')).toEqual({ qty: 'Не хватает' });
  });
  it('keeps the first message per field and skips incomplete entries', () => {
    const details = [
      { field: 'qty', message: 'A' },
      { field: 'qty', message: 'B' },
      { field: 'x' },
      { loc: [1] },
    ];
    expect(fieldErrors(ErrorCode.CONFLICT, details, 'x')).toEqual({ qty: 'A' });
  });
});

describe('guards', () => {
  it('narrows records and strings', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord(null)).toBe(false);
    expect(readString({ a: 'x' }, 'a')).toBe('x');
    expect(readString({ a: 1 }, 'a')).toBeUndefined();
    expect(readString('nope', 'a')).toBeUndefined();
  });
});

describe('sort', () => {
  it('compares numbers, strings and nulls', () => {
    expect(compareValues(1, 2)).toBeLessThan(0);
    expect(compareValues('Б', 'А')).toBeGreaterThan(0);
    expect(compareValues(null, 1)).toBe(1);
    expect(compareValues(1, null)).toBe(-1);
    expect(compareValues(3, 3)).toBe(0);
  });
  it('sorts both directions with nulls last', () => {
    const rows = [{ v: 2 }, { v: null }, { v: 5 }];
    expect(sortBy(rows, (r) => r.v, 'desc').map((r) => r.v)).toEqual([5, 2, null]);
    expect(sortBy(rows, (r) => r.v, 'asc').map((r) => r.v)).toEqual([2, 5, null]);
  });
  it('cycles header clicks', () => {
    expect(nextSort(null, 'a')).toEqual({ key: 'a', dir: 'desc' });
    expect(nextSort({ key: 'a', dir: 'desc' }, 'a')).toEqual({ key: 'a', dir: 'asc' });
    expect(nextSort({ key: 'a', dir: 'asc' }, 'a')).toEqual({ key: 'a', dir: 'desc' });
    expect(nextSort({ key: 'a', dir: 'asc' }, 'b')).toEqual({ key: 'b', dir: 'desc' });
  });
});

describe('pivotMatrix', () => {
  it('pivots rows and skips incomplete ones', () => {
    const m = pivotMatrix([
      { product_id: 1, product_name: 'A', marketplace_code: 'ozon', marketplace_name: 'Ozon' },
      { product_id: 1, product_name: 'A', marketplace_code: 'wb', marketplace_name: null },
      { product_id: 2, product_name: 'Б', marketplace_code: 'ozon', marketplace_name: 'Ozon' },
      { product_id: null, product_name: null, marketplace_code: 'ozon' },
      { product_id: 3, marketplace_code: null },
    ]);
    expect(m.products).toEqual([
      { id: '1', name: 'A' },
      { id: '2', name: 'Б' },
    ]);
    expect(m.marketplaces).toEqual([
      { code: 'ozon', name: 'Ozon' },
      { code: 'wb', name: 'wb' },
    ]);
    expect(m.cell('2', 'wb')).toBeUndefined();
    expect(m.cell('1', 'wb')?.marketplace_code).toBe('wb');
  });
  it('falls back to the id when the product name is missing', () => {
    expect(pivotMatrix([{ product_id: 7, marketplace_code: 'wb' }]).products).toEqual([
      { id: '7', name: '7' },
    ]);
  });
});
