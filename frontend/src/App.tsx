/** Compose routing, cache and cross-page feedback outside the presentation layer. */
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from './components/AppLayout';
import { Skeleton } from './components/Skeleton';
import { ToastStack, type ToastItem } from './components/ToastStack';
import { DECEMBER_PERIOD, STALE_TIME_MS, TOAST_MS, TOAST_ERROR_MS } from './constants';
import { MarketplaceCode } from './enums';
import { usePeriod } from './hooks/usePeriod';
import { usePurchases } from './hooks/usePurchases';
import { useSales } from './hooks/useSales';
import { useSync } from './hooks/useSync';
import { useResetDemo } from './hooks/useResetDemo';
import { ToastContext, type Notify } from './hooks/useToast';
import { maxDate, toIsoDate } from './lib/dates';
import { buildPresets } from './lib/period';
import StockPage from './pages/StockPage';
import PurchasesPage from './pages/PurchasesPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const SalesPage = lazy(() => import('./pages/SalesPage'));
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: STALE_TIME_MS } },
});

/** Centralize timer cleanup so a routed page can unmount immediately after success. */
function useNotifications() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const sequence = useRef(0);
  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);
  const notify = useCallback<Notify>(
    (text, tone = 'info') => {
      const id = ++sequence.current;
      setItems((current) => [...current, { id, text, tone }]);
      timers.current.set(
        id,
        window.setTimeout(() => dismiss(id), tone === 'error' ? TOAST_ERROR_MS : TOAST_MS),
      );
    },
    [dismiss],
  );
  useEffect(() => {
    const active = timers.current;
    return () => {
      active.forEach((timer) => window.clearTimeout(timer));
      active.clear();
    };
  }, []);
  return { items, notify, dismiss };
}

/** Anchor the last-week preset to the latest known operation, independent of the active filter. */
function Workspace() {
  const { items, notify, dismiss } = useNotifications();
  const { period, setPeriod } = usePeriod();
  const sales = useSales({});
  const purchases = usePurchases({});
  const anchor =
    maxDate([...(sales.data ?? []), ...(purchases.data ?? [])].map((row) => row.date)) ??
    DECEMBER_PERIOD.to ??
    toIsoDate(new Date());
  const ozon = useSync(MarketplaceCode.OZON);
  const wb = useSync(MarketplaceCode.WB);
  const reset = useResetDemo();
  const actions = [ozon, wb, reset];
  const failed = actions.find((action) => action.error);
  function clearErrors() {
    actions.forEach((action) => action.reset());
  }
  async function synchronize(code: MarketplaceCode) {
    clearErrors();
    try {
      const result = await (code === MarketplaceCode.OZON ? ozon : wb).mutate();
      const channel = code === MarketplaceCode.OZON ? 'Ozon' : 'WB';
      notify(
        `${channel} · Получено ${result.received}, добавлено ${result.inserted}, обновлено ${result.updated}, пропущено ${result.skipped}`,
      );
    } catch {
      // The layout keeps the mutation error visible with the support request ID.
      return;
    }
  }
  async function restore() {
    clearErrors();
    try {
      await reset.mutate();
    } catch {
      return;
    }
    setPeriod({});
    notify('Демо-данные восстановлены.');
  }
  return (
    <ToastContext.Provider value={notify}>
      <AppLayout
        period={period}
        presets={buildPresets(anchor)}
        onChange={setPeriod}
        onSync={synchronize}
        onReset={restore}
        busy={actions.some((action) => action.pending)}
        error={failed?.error ?? null}
        requestId={failed?.requestId ?? null}
        onDismiss={clearErrors}
      >
        <Suspense fallback={<Skeleton />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/sales" element={<SalesPage />} />
            <Route path="/stock" element={<StockPage />} />
            <Route path="/purchases" element={<PurchasesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
      <ToastStack items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

/** Share one cache and browser history across every section. */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Workspace />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
