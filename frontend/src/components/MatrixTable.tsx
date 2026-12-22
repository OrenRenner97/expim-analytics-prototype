/** Product × marketplace matrix: where each product earns, cells tinted by margin. */
import { formatQty, marginTone } from '../lib/format';
import { pivotMatrix, type MatrixSourceRow } from '../lib/matrix';
import t from './DataTable.module.css';
import { MarginBadge } from './MarginBadge';
import s from './MatrixTable.module.css';
import { Money } from './Money';

/** Minimal product×marketplace report row. */
export interface MatrixRow extends MatrixSourceRow {
  qty: number;
  profit: number;
  margin_pct: number | null;
}

/** Props of {@link MatrixTable}. */
export interface MatrixTableProps {
  rows: readonly MatrixRow[];
}

/** Pivot table of profit and margin. */
export function MatrixTable({ rows }: MatrixTableProps) {
  const m = pivotMatrix(rows);
  return (
    <div className={t.wrap}>
      <table className={t.table}>
        <caption className="visually-hidden">Прибыль и маржа по товарам и площадкам</caption>
        <thead>
          <tr>
            <th scope="col">Товар</th>
            {m.marketplaces.map((mp) => (
              <th key={mp.code} scope="col" className={s.cell}>
                {mp.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.products.map((p) => (
            <tr key={p.id}>
              <th scope="row">{p.name}</th>
              {m.marketplaces.map((mp) => {
                const c = m.cell(p.id, mp.code);
                if (!c) {
                  return (
                    <td key={mp.code} className={`${s.cell} ${s.none}`}>
                      нет продаж
                    </td>
                  );
                }
                return (
                  <td key={mp.code} className={`${s.cell} ${s[marginTone(c.margin_pct)]}`}>
                    <div className={s.inner}>
                      <Money value={c.profit} signed />
                      <span className={s.meta}>
                        <MarginBadge value={c.margin_pct} /> · {formatQty(c.qty)}
                      </span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
