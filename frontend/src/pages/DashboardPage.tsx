/** Owner overview with URL-addressable drill-downs and server-calculated financial results. */
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AllocationsTable } from '../components/AllocationsTable';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Drawer } from '../components/Drawer';
import { EmptyState } from '../components/EmptyState';
import { ErrorBox } from '../components/ErrorBox';
import { ExpensesChart } from '../components/ExpensesChart';
import { Formula } from '../components/Formula';
import { KpiGrid } from '../components/KpiGrid';
import { MarginBadge } from '../components/MarginBadge';
import { MarketplaceBadge } from '../components/MarketplaceBadge';
import { MatrixTable } from '../components/MatrixTable';
import { Money } from '../components/Money';
import { ProfitChart } from '../components/ProfitChart';
import { ReportTable } from '../components/ReportTable';
import { SaleDetail } from '../components/SaleDetail';
import { SalesTable } from '../components/SalesTable';
import { Skeleton } from '../components/Skeleton';
import { StockTable } from '../components/StockTable';
import { URL_PARAM } from '../constants';
import { KpiId, KPI_LABEL, ReportGroup, isKpiId } from '../enums';
import type { QueryResult } from '../hooks/useData';
import { usePeriod } from '../hooks/usePeriod';
import { useReport } from '../hooks/useReport';
import { useSale } from '../hooks/useSale';
import { useSales } from '../hooks/useSales';
import { useStock } from '../hooks/useStock';
import { useSummary, type SummaryOut } from '../hooks/useSummary';
import { formatDate } from '../lib/format';
import { periodLabel } from '../lib/period';
import s from './DashboardPage.module.css';

const NO_SALES = 'За выбранный период нет продаж.';

interface ResultProps<T> {
  query: QueryResult<T>;
  children: (data: T) => ReactNode;
}

/** Let an individual report retry without hiding the rest of the dashboard. */
function Result<T>({ query, children }: ResultProps<T>) {
  if (query.error)
    return <ErrorBox message={query.error} requestId={query.requestId} onRetry={query.refetch} />;
  if (query.loading || query.data === undefined) return <Skeleton />;
  return children(query.data);
}

interface ReportProps {
  group: ReportGroup;
  summary: SummaryOut;
}

/** Pair each chart with the same server rows so the table remains an accessible alternative. */
function Report({ group, summary }: ReportProps) {
  const query = useReport(group);
  const products = group === ReportGroup.PRODUCT;
  return (
    <Result query={query}>
      {(rows) => {
        if (rows.length === 0) return <EmptyState text={NO_SALES} />;
        if (group === ReportGroup.PRODUCT_MARKETPLACE) return <MatrixTable rows={rows} />;
        return (
          <div className={s.report}>
            <ReportTable
              rows={rows}
              totals={summary}
              nameHeader={products ? 'Товар' : 'Площадка'}
              sortName={(row) => (products ? row.product_name : row.marketplace_name) ?? row.key}
              renderName={(row) =>
                products ? (
                  (row.product_name ?? row.key)
                ) : (
                  <MarketplaceBadge
                    code={row.marketplace_code ?? undefined}
                    name={row.marketplace_name ?? row.key}
                  />
                )
              }
            />
            <div className={s.chart}>
              {products ? (
                <ProfitChart rows={rows} />
              ) : (
                <ExpensesChart rows={rows} totals={summary.expenses} />
              )}
            </div>
          </div>
        );
      }}
    </Result>
  );
}

function Reports({ summary }: { summary: SummaryOut }) {
  const { period, setPeriod } = usePeriod();
  if (summary.sales_count === 0)
    return (
      <Card title="Продажи">
        <EmptyState
          text={NO_SALES}
          action={
            period.from || period.to ? (
              <Button onClick={() => setPeriod({})}>Показать весь период</Button>
            ) : undefined
          }
        />
      </Card>
    );
  return (
    <>
      <Card title="Прибыль по товарам">
        <Report group={ReportGroup.PRODUCT} summary={summary} />
      </Card>
      <Card title="Площадки" subtitle="Комиссия, логистика и реклама">
        <Report group={ReportGroup.MARKETPLACE} summary={summary} />
      </Card>
      <Card title="Товар × площадка" subtitle="Прибыль, маржа и количество продаж в штуках">
        <Report group={ReportGroup.PRODUCT_MARKETPLACE} summary={summary} />
      </Card>
    </>
  );
}

interface DrillProps {
  kpi: KpiId;
  summary: SummaryOut;
  open: (id: number) => void;
}

/** Show the calculation with the actual ledger amounts, including zero-revenue periods. */
function ProfitFormula({ summary }: { summary: SummaryOut }) {
  return (
    <Formula
      headline={
        <>
          Прибыль <Money value={summary.profit} signed /> <MarginBadge value={summary.margin_pct} />
        </>
      }
    >
      Выручка <Money value={summary.revenue} /> − себестоимость <Money value={summary.cogs} /> − расходы{' '}
      <Money value={summary.expenses.total} />
    </Formula>
  );
}

function Lots({ id }: { id: number }) {
  const sale = useSale(id);
  return <Result query={sale}>{(row) => <AllocationsTable rows={row.allocations} cogs={row.cogs} />}</Result>;
}

function SalesDrill({ kpi, summary, open }: DrillProps) {
  const query = useSales();
  return (
    <Result query={query}>
      {(rows) => {
        if (rows.length === 0) return <EmptyState text={NO_SALES} />;
        if (kpi === KpiId.COGS)
          return (
            <div className={s.sections}>
              <Formula
                headline={
                  <>
                    Себестоимость FIFO <Money value={summary.cogs} />
                  </>
                }
              >
                Сначала списываются самые ранние поступления.
              </Formula>
              {rows.map((row) => (
                <section key={row.id}>
                  <Button onClick={() => open(row.id)}>
                    Продажа № {row.id} · {formatDate(row.date)}
                  </Button>
                  <p className={s.meta}>
                    {row.product_name} · {row.marketplace_name}
                  </p>
                  <Lots id={row.id} />
                </section>
              ))}
            </div>
          );
        return (
          <>
            <ProfitFormula summary={summary} />
            {kpi === KpiId.MARGIN && (
              <p className={s.meta}>
                Маржа = прибыль / выручка × 100 %. При нулевой выручке маржа не определяется.
              </p>
            )}
            <p className={s.meta}>Выберите продажу, чтобы увидеть списания по партиям и статьи расходов.</p>
            <SalesTable
              rows={rows}
              totals={summary}
              view={kpi === KpiId.EXPENSES ? 'expenses' : kpi === KpiId.REVENUE ? 'revenue' : 'profit'}
              onOpen={open}
            />
          </>
        );
      }}
    </Result>
  );
}

function StockDrill({ summary }: { summary: SummaryOut }) {
  const stock = useStock();
  return (
    <Result query={stock}>
      {(items) =>
        summary.stock_qty === 0 ? (
          <EmptyState text="На складе нет остатков." />
        ) : (
          <StockTable items={items} totalQty={summary.stock_qty} totalValue={summary.stock_value} />
        )
      }
    </Result>
  );
}

function SaleDrill({ id }: { id: number }) {
  const sale = useSale(id);
  return <Result query={sale}>{(data) => <SaleDetail sale={data} />}</Result>;
}

/** Keep linked sales and metrics in browser history without losing the selected period. */
export default function DashboardPage() {
  const [params, setParams] = useSearchParams();
  const { period } = usePeriod();
  const summary = useSummary();
  const kpi = params.get(URL_PARAM.KPI);
  const id = Number(params.get(URL_PARAM.SALE));
  const detail = kpi !== KpiId.STOCK && Number.isSafeInteger(id) && id > 0;
  function select(metric?: KpiId, sale?: number) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (metric) next.set(URL_PARAM.KPI, metric);
      else next.delete(URL_PARAM.KPI);
      if (sale) next.set(URL_PARAM.SALE, String(sale));
      else next.delete(URL_PARAM.SALE);
      return next;
    });
  }
  return (
    <Result query={summary}>
      {(data) => (
        <div className={s.sections}>
          <h2 className={s.heading}>Итоги {periodLabel(period)}</h2>
          <KpiGrid summary={data} onOpen={(metric) => select(metric)} />
          <Reports summary={data} />
          {isKpiId(kpi) && (
            <Drawer
              key={detail ? id : kpi}
              title={detail ? 'Продажа № ' + id : KPI_LABEL[kpi]}
              onClose={() => select()}
              onBack={detail ? () => select(kpi) : undefined}
            >
              {detail ? (
                <SaleDrill id={id} />
              ) : kpi === KpiId.STOCK ? (
                <StockDrill summary={data} />
              ) : (
                <SalesDrill kpi={kpi} summary={data} open={(sale) => select(kpi, sale)} />
              )}
            </Drawer>
          )}
        </div>
      )}
    </Result>
  );
}
