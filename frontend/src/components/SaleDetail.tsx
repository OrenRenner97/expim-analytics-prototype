/**
 * Breakdown of one sale: how revenue turns into profit, which FIFO lots covered it and which
 * marketplace charges apply. Pure presentation — the page passes the loaded sale.
 */
import { EXPENSE_TYPE_LABEL, type ExpenseType } from '../enums';
import { formatDate, formatMoney, formatQty } from '../lib/format';
import { MarginBadge } from './MarginBadge';
import { MarketplaceBadge } from './MarketplaceBadge';
import { Money } from './Money';
import s from './SaleDetail.module.css';

/** FIFO lot that covered (part of) the sale. */
export interface SaleDetailLot {
  purchase_id: number;
  purchase_date: string;
  qty: number;
  unit_cost: number;
  amount: number;
}

/** Sale with its FIFO lots and expense items. */
export interface SaleDetailData {
  id: number;
  date: string;
  marketplace_code: string;
  marketplace_name: string;
  product_name: string;
  qty: number;
  unit_price: number;
  revenue: number;
  cogs: number;
  expenses: { total: number };
  profit: number;
  margin_pct: number | null;
  allocations: readonly SaleDetailLot[];
  expense_items: readonly { id: number; type: ExpenseType; amount: number }[];
}

/** Props of {@link SaleDetail}. */
export interface SaleDetailProps {
  sale: SaleDetailData;
}

/** Revenue − FIFO cost − expenses = profit, with every term traced to its source rows. */
export function SaleDetail({ sale }: SaleDetailProps) {
  return (
    <div className={s.detail}>
      <p className={s.meta}>
        {formatDate(sale.date)} ·{' '}
        <MarketplaceBadge code={sale.marketplace_code} name={sale.marketplace_name} /> ·{' '}
        <strong>{sale.product_name}</strong>
      </p>

      <dl className={s.formula} aria-label="Расчёт прибыли">
        <div className={s.term}>
          <dt>Выручка</dt>
          <dd>
            {formatQty(sale.qty)} × {formatMoney(sale.unit_price)} = <Money value={sale.revenue} />
          </dd>
        </div>
        <div className={s.term}>
          <dt>− Себестоимость FIFO</dt>
          <dd>
            <Money value={sale.cogs} />
          </dd>
        </div>
        <div className={s.term}>
          <dt>− Расходы маркетплейса</dt>
          <dd>
            <Money value={sale.expenses.total} />
          </dd>
        </div>
        <div className={`${s.term} ${s.result}`}>
          <dt>= Прибыль</dt>
          <dd>
            <Money value={sale.profit} signed /> <MarginBadge value={sale.margin_pct} />
          </dd>
        </div>
      </dl>

      <h3 className={s.heading}>Себестоимость: из каких партий списан товар</h3>
      <table className={s.table}>
        <caption className={s.srOnly}>FIFO-партии продажи</caption>
        <thead>
          <tr>
            <th scope="col">Партия</th>
            <th scope="col">Дата поступления</th>
            <th scope="col" className={s.num}>
              Кол-во
            </th>
            <th scope="col" className={s.num}>
              Цена
            </th>
            <th scope="col" className={s.num}>
              Сумма
            </th>
          </tr>
        </thead>
        <tbody>
          {sale.allocations.map((lot) => (
            <tr key={lot.purchase_id}>
              <td>№{lot.purchase_id}</td>
              <td>{formatDate(lot.purchase_date)}</td>
              <td className={s.num}>{formatQty(lot.qty)}</td>
              <td className={s.num}>{formatMoney(lot.unit_cost)}</td>
              <td className={s.num}>{formatMoney(lot.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className={s.heading}>Расходы маркетплейса</h3>
      {sale.expense_items.length ? (
        <ul className={s.expenses}>
          {sale.expense_items.map((item) => (
            <li key={item.id}>
              <span>{EXPENSE_TYPE_LABEL[item.type]}</span>
              <Money value={item.amount} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.muted}>Расходов по этой продаже нет.</p>
      )}
    </div>
  );
}
