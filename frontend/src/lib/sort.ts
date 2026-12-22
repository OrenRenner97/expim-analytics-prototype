/** Stable, locale-aware sorting for table columns. */

/** A sortable cell value; null always goes last. */
export type SortValue = number | string | null;

/** Sort direction. */
export type SortDir = 'asc' | 'desc';

/** Compares two values ascending: numbers numerically, strings by Russian collation, nulls last. */
export function compareValues(a: SortValue, b: SortValue): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'ru');
}

/** Returns a sorted copy; nulls stay at the end in both directions. */
export function sortBy<T>(rows: readonly T[], getter: (row: T) => SortValue, dir: SortDir): T[] {
  const k = dir === 'asc' ? 1 : -1;
  return [...rows].sort((x, y) => {
    const a = getter(x);
    const b = getter(y);
    if (a === null || b === null) return compareValues(a, b);
    return compareValues(a, b) * k;
  });
}

/** Header click cycle: new column → desc (biggest first, what an owner looks for), same column → flip. */
export function nextSort(
  current: { key: string; dir: SortDir } | null,
  key: string,
): { key: string; dir: SortDir } {
  if (current?.key === key) return { key, dir: current.dir === 'desc' ? 'asc' : 'desc' };
  return { key, dir: 'desc' };
}
