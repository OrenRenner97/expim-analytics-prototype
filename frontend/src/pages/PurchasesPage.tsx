/** Review receipts, enter new lots and explain why allocated lots cannot be deleted. */
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable, type Column } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { ErrorBox } from '../components/ErrorBox';
import { Modal } from '../components/Modal';
import { Money } from '../components/Money';
import { PurchaseForm } from '../components/PurchaseForm';
import { Skeleton } from '../components/Skeleton';
import { useToast } from '../hooks/useToast';

import { useCreatePurchase, type PurchaseRequest } from '../hooks/useCreatePurchase';
import { useDeletePurchase } from '../hooks/useDeletePurchase';
import { usePeriod } from '../hooks/usePeriod';
import { useProducts } from '../hooks/useProducts';
import { usePurchases, type PurchaseOut } from '../hooks/usePurchases';
import { toIsoDate } from '../lib/dates';
import { formatDate, formatQty } from '../lib/format';
import { periodLabel } from '../lib/period';
import s from './PurchasesPage.module.css';

const columns: Column<PurchaseOut>[] = [
  { key: 'date', header: 'Дата', render: (r) => formatDate(r.date), sortValue: (r) => r.date },
  {
    key: 'product',
    header: 'Товар',
    render: (r) => <strong>{r.product_name}</strong>,
    sortValue: (r) => r.product_name,
  },
  {
    key: 'qty',
    header: 'Количество',
    align: 'right',
    render: (r) => formatQty(r.qty),
    sortValue: (r) => r.qty,
  },
  {
    key: 'unit_cost',
    header: 'Цена за шт.',
    align: 'right',
    render: (r) => <Money value={r.unit_cost} />,
    sortValue: (r) => r.unit_cost,
  },
  {
    key: 'total',
    header: 'Сумма',
    align: 'right',
    render: (r) => <Money value={r.total} />,
    sortValue: (r) => r.total,
  },
  {
    key: 'remaining_qty',
    header: 'Остаток',
    align: 'right',
    render: (r) => formatQty(r.remaining_qty),
    sortValue: (r) => r.remaining_qty,
  },
  {
    key: 'remaining_value',
    header: 'Стоимость остатка',
    align: 'right',
    render: (r) => <Money value={r.remaining_value} />,
    sortValue: (r) => r.remaining_value,
  },
];

/** Only mount the catalog query while entering a new receipt. */
function NewPurchase({ done, close }: { done: (text: string) => void; close: () => void }) {
  const products = useProducts();
  const create = useCreatePurchase();
  const { period } = usePeriod();
  async function save(values: PurchaseRequest) {
    try {
      const row = await create.mutate(values);
      const outside = (period.from && row.date < period.from) || (period.to && row.date > period.to);
      done('Поступление добавлено.' + (outside ? ' Дата вне выбранного периода.' : ''));
      close();
    } catch {
      // The mutation exposes the rejection and per-field details below.
      return;
    }
  }
  return (
    <Modal
      title="Добавить поступление"
      onClose={() => {
        if (create.pending === false) close();
      }}
    >
      <div className={s.editor}>
        {products.loading ? (
          <Skeleton />
        ) : products.error ? (
          <ErrorBox message={products.error} requestId={products.requestId} onRetry={products.refetch} />
        ) : products.data?.length ? (
          <PurchaseForm
            products={products.data}
            initialDate={period.to ?? toIsoDate(new Date())}
            pending={create.pending}
            fieldErrors={create.fieldErrors}
            onSave={save}
            onCancel={close}
          />
        ) : (
          <EmptyState text="В каталоге нет товаров." />
        )}
        {products.data?.length ? null : <Button onClick={close}>Закрыть</Button>}
        {create.error && <ErrorBox message={create.error} requestId={create.requestId} />}
      </div>
    </Modal>
  );
}

/** Keep the confirmation open on conflict so the user can read the server explanation. */
function DeletePurchase({
  row,
  close,
  done,
}: {
  row: PurchaseOut;
  close: () => void;
  done: (text: string) => void;
}) {
  const remove = useDeletePurchase();
  async function confirm() {
    try {
      await remove.mutate(row.id);
    } catch {
      return;
    }
    done('Поступление удалено.');
    close();
  }
  return (
    <Modal
      title={'Удалить поступление №' + row.id + '?'}
      onClose={() => {
        if (remove.pending === false) close();
      }}
    >
      <div className={s.editor}>
        <p>
          {row.product_name} · {formatDate(row.date)} · {formatQty(row.qty)} · <Money value={row.total} />
        </p>
        {remove.error && <ErrorBox message={remove.error} requestId={remove.requestId} />}
        <footer>
          <Button disabled={remove.pending} onClick={close}>
            Отмена
          </Button>
          <Button variant="danger" disabled={remove.pending} onClick={confirm}>
            Удалить
          </Button>
        </footer>
      </div>
    </Modal>
  );
}

/** Keep the create action available when the selected period has no receipts. */
export default function PurchasesPage() {
  const purchases = usePurchases();
  const { period } = usePeriod();
  const [dialog, setDialog] = useState<'create' | number | null>(null);
  const done = useToast();
  function close() {
    setDialog(null);
  }
  const rows = purchases.data ?? [];
  const selected = rows.find((row) => row.id === dialog);
  const actions: Column<PurchaseOut> = {
    key: 'remove',
    header: 'Действие',
    render: (row) => (
      <Button
        variant="danger"
        aria-label={'Удалить поступление №' + row.id}
        onClick={() => setDialog(row.id)}
      >
        Удалить
      </Button>
    ),
  };
  return (
    <Card
      title="Поступления"
      subtitle={periodLabel(period)}
      actions={
        <Button variant="primary" onClick={() => setDialog('create')}>
          Добавить поступление
        </Button>
      }
    >
      {purchases.loading ? (
        <Skeleton />
      ) : purchases.error ? (
        <ErrorBox message={purchases.error} requestId={purchases.requestId} onRetry={purchases.refetch} />
      ) : rows.length ? (
        <DataTable
          columns={[...columns, actions]}
          rows={rows}
          rowKey={(r) => r.id}
          caption="Поступления товаров"
          initialSort={{ key: 'date', dir: 'desc' }}
        />
      ) : (
        <EmptyState text="За этот период поступлений нет. Измените период или добавьте поступление." />
      )}
      {dialog === 'create' && <NewPurchase done={done} close={close} />}
      {selected && <DeletePurchase row={selected} close={close} done={done} />}
    </Card>
  );
}
