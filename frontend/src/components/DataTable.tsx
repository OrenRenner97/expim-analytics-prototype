/** Generic table with click-to-sort headers; scrolls horizontally inside its container on phones. */
import { useMemo, useState, type ReactNode } from 'react';
import { nextSort, sortBy, type SortDir, type SortValue } from '../lib/sort';
import s from './DataTable.module.css';

/** Column definition. */
export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  /** Value used for sorting; columns without it are not sortable. */
  sortValue?: (row: T) => SortValue;
  align?: 'left' | 'right' | 'center';
}

/** Props of {@link DataTable}. */
export interface DataTableProps<T> {
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string | number;
  /** Makes rows open a detail view; a keyboard-accessible button is rendered in the first cell. */
  onRowOpen?: (row: T) => void;
  rowOpenLabel?: (row: T) => string;
  footer?: ReactNode;
  caption?: string;
  initialSort?: { key: string; dir: SortDir };
}

const ARROW: Record<SortDir, string> = { asc: '▲', desc: '▼' };

/** Sortable data table. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowOpen,
  rowOpenLabel,
  footer,
  caption,
  initialSort,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: SortDir } | null>(initialSort ?? null);

  const sorted = useMemo(() => {
    const getter = sort ? columns.find((c) => c.key === sort.key)?.sortValue : undefined;
    return sort && getter ? sortBy(rows, getter, sort.dir) : rows;
  }, [rows, columns, sort]);

  const alignClass = (a?: Column<T>['align']) =>
    a === 'right' ? s.right : a === 'center' ? s.center : undefined;

  return (
    <div className={s.wrap}>
      <table className={s.table}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => {
              const dir = sort?.key === c.key ? sort.dir : undefined;
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={alignClass(c.align)}
                  aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
                >
                  {c.sortValue ? (
                    <button
                      type="button"
                      className={s.sortBtn}
                      onClick={() => setSort(nextSort(sort, c.key))}
                    >
                      {c.header}
                      {dir && (
                        <span className={s.arrow} aria-hidden="true">
                          {ARROW[dir]}
                        </span>
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={rowKey(row)}
              className={onRowOpen ? s.rowBtn : undefined}
              onClick={onRowOpen ? () => onRowOpen(row) : undefined}
            >
              {columns.map((c, i) => (
                <td key={c.key} className={alignClass(c.align)}>
                  {i === 0 && onRowOpen ? (
                    <button
                      type="button"
                      className={s.openBtn}
                      aria-label={rowOpenLabel?.(row)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRowOpen(row);
                      }}
                    >
                      {c.render(row)}
                    </button>
                  ) : (
                    c.render(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </table>
    </div>
  );
}
