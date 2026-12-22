/** Drill down from the closing stock balance to its original FIFO lots. */
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable, type Column } from '../components/DataTable';
import { Drawer } from '../components/Drawer';
import { EmptyState } from '../components/EmptyState';
import { ErrorBox } from '../components/ErrorBox';
import { Money } from '../components/Money';
import { Skeleton } from '../components/Skeleton';
import { useStock, type StockOut, type LotOut } from '../hooks/useStock';
import { useSummary } from '../hooks/useSummary';
import { usePeriod } from '../hooks/usePeriod';
import { formatDate, formatQty } from '../lib/format';
import s from './StockPage.module.css';

const products: Column<StockOut>[] = [
  {
    key: 'name',
    header: 'Товар',
    render: (r) => (
      <span className={s.product}>
        {r.product_name}
        <span aria-hidden="true">›</span>
      </span>
    ),
    sortValue: (r) => r.product_name,
  },
  { key: 'qty', header: 'Остаток', align: 'right', render: (r) => formatQty(r.qty), sortValue: (r) => r.qty },
  {
    key: 'value',
    header: 'Стоимость',
    align: 'right',
    render: (r) => <Money value={r.value} />,
    sortValue: (r) => r.value,
  },
  {
    key: 'avg',
    header: 'Средняя себестоимость',
    align: 'right',
    render: (r) => <Money value={r.avg_cost} />,
    sortValue: (r) => r.avg_cost,
  },
];
const lots: Column<LotOut>[] = [
  { key: 'id', header: 'Партия', render: (r) => '№' + r.purchase_id, sortValue: (r) => r.purchase_id },
  { key: 'date', header: 'Поступление', render: (r) => formatDate(r.date), sortValue: (r) => r.date },
  {
    key: 'qty',
    header: 'Остаток',
    align: 'right',
    render: (r) => formatQty(r.remaining_qty),
    sortValue: (r) => r.remaining_qty,
  },
  {
    key: 'cost',
    header: 'Цена за шт.',
    align: 'right',
    render: (r) => <Money value={r.unit_cost} />,
    sortValue: (r) => r.unit_cost,
  },
  {
    key: 'value',
    header: 'Стоимость',
    align: 'right',
    render: (r) => <Money value={r.value} />,
    sortValue: (r) => r.value,
  },
];

/** Read the total from the ledger and keep only the selected product ID in local state. */
export default function StockPage() {
  const stock = useStock();
  const summary = useSummary();
  const { period, setPeriod } = usePeriod();
  const [selected, setSelected] = useState<number | null>(null);
  const product = stock.data?.find((row) => row.product_id === selected);
  const cutoff = period.to ? 'На ' + formatDate(period.to) : 'На текущий момент';
  if (stock.loading) return <Skeleton />;
  if (stock.error)
    return <ErrorBox message={stock.error} requestId={stock.requestId} onRetry={stock.refetch} />;
  const rows = stock.data ?? [];
  return (
    <div className={s.page}>
      <Card title="Деньги в остатках" subtitle={cutoff}>
        {summary.error ? (
          <ErrorBox message={summary.error} requestId={summary.requestId} onRetry={summary.refetch} />
        ) : summary.data ? (
          <div className={s.total}>
            <strong>
              <Money value={summary.data.stock_value} />
            </strong>
            <span>{formatQty(summary.data.stock_qty)}</span>
          </div>
        ) : (
          <Skeleton rows={1} />
        )}
      </Card>
      <Card title="Остатки по товарам" subtitle="Выберите товар, чтобы увидеть партии">
        {rows.some((row) => row.qty > 0) ? (
          <DataTable
            columns={products}
            rows={rows}
            rowKey={(r) => r.product_id}
            caption="Остатки по товарам"
            onRowOpen={(r) => setSelected(r.product_id)}
            rowOpenLabel={(r) => 'Партии товара «' + r.product_name + '»'}
          />
        ) : (
          <EmptyState
            text="На складе нет товаров на выбранную дату."
            action={period.to ? <Button onClick={() => setPeriod({})}>Сбросить период</Button> : undefined}
          />
        )}
      </Card>
      {product && (
        <Drawer title={'Партии · ' + product.product_name} onClose={() => setSelected(null)}>
          <p className={s.caption}>
            {cutoff} · {formatQty(product.qty)} · <Money value={product.value} />
          </p>
          {product.lots.length ? (
            <DataTable
              columns={lots}
              rows={product.lots}
              rowKey={(r) => r.purchase_id}
              caption="Остатки партий"
            />
          ) : (
            <EmptyState text="Все партии списаны." />
          )}
        </Drawer>
      )}
    </div>
  );
}
