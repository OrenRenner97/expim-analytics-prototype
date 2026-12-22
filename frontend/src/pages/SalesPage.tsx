/** Sales workspace: list with period totals, sale breakdown (FIFO + charges), add and delete. */
import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Drawer } from '../components/Drawer';
import { EmptyState } from '../components/EmptyState';
import { ErrorBox } from '../components/ErrorBox';
import { Modal } from '../components/Modal';
import { SaleDetail } from '../components/SaleDetail';
import { SaleForm, type SaleFormValues } from '../components/SaleForm';
import { SalesTable } from '../components/SalesTable';
import { Skeleton } from '../components/Skeleton';
import { useCreateSale } from '../hooks/useCreateSale';
import { useDeleteSale } from '../hooks/useDeleteSale';
import { useMarketplaces } from '../hooks/useMarketplaces';
import { usePeriod } from '../hooks/usePeriod';
import { useProducts } from '../hooks/useProducts';
import { useSale } from '../hooks/useSale';
import { useSales } from '../hooks/useSales';
import { useSummary } from '../hooks/useSummary';
import { useToast } from '../hooks/useToast';
import { toIsoDate } from '../lib/dates';
import { formatDate, formatMoney } from '../lib/format';
import { periodLabel } from '../lib/period';
import s from './SalesPage.module.css';

const SALE_PARAM = 'sale';

/** Catalog queries mount only while the form is open. */
function NewSale({ close, done }: { close: () => void; done: (text: string) => void }) {
  const products = useProducts();
  const marketplaces = useMarketplaces();
  const create = useCreateSale();
  const { period } = usePeriod();
  async function save(values: SaleFormValues) {
    try {
      const sale = await create.mutate(values);
      done(`Продажа сохранена: себестоимость по FIFO — ${formatMoney(sale.cogs)}.`);
      close();
    } catch {
      // Error text and field errors are exposed by the mutation hook and rendered by the form.
      return;
    }
  }
  const loading = products.loading || marketplaces.loading;
  const loadError = products.error ?? marketplaces.error;
  return (
    <Modal title="Добавить продажу" onClose={() => !create.pending && close()}>
      {loading ? (
        <Skeleton />
      ) : loadError ? (
        <ErrorBox message={loadError} onRetry={products.refetch} />
      ) : (
        <SaleForm
          products={products.data ?? []}
          marketplaces={marketplaces.data ?? []}
          defaultDate={period.to ?? toIsoDate(new Date())}
          pending={create.pending}
          error={create.error}
          fieldErrors={create.fieldErrors}
          onSubmit={save}
          onCancel={close}
        />
      )}
    </Modal>
  );
}

/** Sale breakdown in a drawer; deletion asks for confirmation inline. */
function SaleDrawer({ id, close, done }: { id: number; close: () => void; done: (text: string) => void }) {
  const sale = useSale(id);
  const remove = useDeleteSale();
  const [confirming, setConfirming] = useState(false);
  async function confirmDelete() {
    try {
      await remove.mutate(id);
    } catch {
      return;
    }
    done('Продажа удалена, показатели пересчитаны.');
    close();
  }
  return (
    <Drawer title={`Продажа №${id}`} onClose={close}>
      {sale.loading ? (
        <Skeleton />
      ) : sale.error ? (
        <ErrorBox message={sale.error} requestId={sale.requestId} onRetry={sale.refetch} />
      ) : sale.data ? (
        <div className={s.drawer}>
          <SaleDetail sale={sale.data} />
          {remove.error && <ErrorBox message={remove.error} requestId={remove.requestId} />}
          {confirming ? (
            <div className={s.confirm} role="group" aria-label="Подтверждение удаления">
              <span>Удалить продажу от {formatDate(sale.data.date)}? FIFO будет пересчитан.</span>
              <Button disabled={remove.pending} onClick={() => setConfirming(false)}>
                Отмена
              </Button>
              <Button variant="danger" disabled={remove.pending} onClick={confirmDelete}>
                Удалить
              </Button>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setConfirming(true)}>
              Удалить продажу
            </Button>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}

/** The open sale lives in the URL (?sale=12) so a breakdown can be shared by link. */
export default function SalesPage() {
  const sales = useSales();
  const summary = useSummary();
  const { period } = usePeriod();
  const done = useToast();
  const [params, setParams] = useSearchParams();
  const [creating, setCreating] = useState(false);
  const openId = Number(params.get(SALE_PARAM)) || null;

  function setOpen(id: number | null) {
    const next = new URLSearchParams(params);
    if (id === null) next.delete(SALE_PARAM);
    else next.set(SALE_PARAM, String(id));
    setParams(next);
  }

  const rows = sales.data ?? [];
  const totals = summary.data && {
    ...summary.data,
    qty: rows.reduce((sum, row) => sum + row.qty, 0),
  };

  return (
    <Card
      title="Продажи"
      subtitle={periodLabel(period)}
      actions={
        <Button variant="primary" onClick={() => setCreating(true)}>
          Добавить продажу
        </Button>
      }
    >
      {sales.loading ? (
        <Skeleton />
      ) : sales.error ? (
        <ErrorBox message={sales.error} requestId={sales.requestId} onRetry={sales.refetch} />
      ) : rows.length ? (
        <>
          <p className={s.hint}>
            Нажмите на продажу, чтобы увидеть, из каких партий и расходов сложилась прибыль.
          </p>
          <SalesTable rows={rows} view="full" onOpen={setOpen} totals={totals ?? undefined} />
        </>
      ) : (
        <EmptyState
          text="За этот период продаж нет. Измените период или добавьте продажу."
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              Добавить продажу
            </Button>
          }
        />
      )}
      {creating && <NewSale close={() => setCreating(false)} done={done} />}
      {openId !== null && <SaleDrawer id={openId} close={() => setOpen(null)} done={done} />}
    </Card>
  );
}
