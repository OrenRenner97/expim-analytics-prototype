// @vitest-environment jsdom
/** Exercise navigation and financial drill-downs through real query hooks. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import DashboardPage from './DashboardPage';

const expenses = { commission: 300, logistics: 100, ads: 150, total: 550 };
const totals = { revenue: 3000, cogs: 1800, profit: 650, margin_pct: 21.67 };
const summary = {
  ...totals,
  expenses,
  stock_value: 1000,
  stock_qty: 1,
  sales_count: 1,
  period: { from: null, to: null },
};
const row = {
  ...totals,
  qty: 2,
  product_name: 'Товар А',
  product_id: 1,
  marketplace_name: 'Ozon',
  marketplace_code: 'ozon',
};
const sale = { ...row, id: 1, expenses, date: '2026-12-05', unit_price: 1500 };
const report = { ...row, key: '1:ozon', ...expenses, expenses_total: 550 };
const detail = {
  ...sale,
  allocations: [
    { purchase_id: 1, purchase_date: '2026-12-01', qty: 1, unit_cost: 800, amount: 800 },
    { purchase_id: 2, purchase_date: '2026-12-03', qty: 1, unit_cost: 1000, amount: 1000 },
  ],
  expense_items: [
    { id: 1, type: 'commission', amount: 300 },
    { id: 2, type: 'logistics', amount: 100 },
    { id: 3, type: 'ads', amount: 150 },
  ],
};
const stock = [
  {
    product_id: 1,
    product_name: 'Товар А',
    value: 1000,
    avg_cost: 1000,
    qty: 1,
    lots: [{ purchase_id: 2, date: '2026-12-03', remaining_qty: 1, unit_cost: 1000, value: 1000 }],
  },
];

function Location() {
  return <output aria-label="URL">{useLocation().search}</output>;
}
function show(path = '/', response = () => Response.json(summary)) {
  const network = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname.endsWith('/summary')) return response();
    if (url.pathname.endsWith('/report')) return Response.json([report]);
    if (url.pathname.endsWith('/sales')) return Response.json([sale]);
    if (url.pathname.endsWith('/sales/1')) return Response.json(detail);
    if (url.pathname.endsWith('/stock')) return Response.json(stock);
    throw new Error('Unexpected endpoint ' + url.pathname);
  });
  vi.stubGlobal('fetch', network);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Location />
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows six KPIs, grouped reports and the sale behind a profit figure', async () => {
  const user = show('/?from=2026-12-01');
  expect(screen.getByRole('status', { name: 'Загрузка' })).toBeTruthy();
  expect(await screen.findByRole('table', { name: 'Прибыль и маржа по товарам и площадкам' })).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /Подробнее/ })).toHaveLength(6);
  expect(screen.getByRole('img', { name: 'Прибыль по товарам' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Структура расходов по площадкам' })).toBeTruthy();
  await user.click(screen.getByRole('button', { name: /^Прибыль:/ }));
  expect(screen.getByLabelText('URL').textContent).toBe('?from=2026-12-01&kpi=profit');
  await user.click(await screen.findByRole('button', { name: /Открыть продажу/ }));
  const dialog = within(screen.getByRole('dialog'));
  expect(await dialog.findByRole('table', { name: 'FIFO-партии продажи' })).toBeTruthy();
  expect(dialog.getByRole('heading', { name: 'Расходы маркетплейса' })).toBeTruthy();
  expect(screen.getByLabelText('URL').textContent).toContain('sale=1');
  await user.click(dialog.getByRole('button', { name: 'Назад' }));
  expect(screen.getByRole('dialog', { name: 'Прибыль' })).toBeTruthy();
  await user.keyboard('{Escape}');
  expect(screen.getByLabelText('URL').textContent).toBe('?from=2026-12-01');
});

it.each([
  ['cogs', 'Списание по партиям'],
  ['stock', 'Остатки по партиям'],
])('opens %s from a shared URL', async (metric, caption) => {
  show('/?kpi=' + metric);
  expect(await screen.findByRole('table', { name: caption })).toBeTruthy();
});

it('keeps the support ID visible and retries a failed summary', async () => {
  let attempts = 0;
  const user = show('/', () =>
    attempts++ === 0
      ? Response.json(
          { error: { code: 'INTERNAL_ERROR', message: 'private', details: [] } },
          { status: 500, headers: { 'x-request-id': 'trace-8' } },
        )
      : Response.json(summary),
  );
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText(/trace-8/)).toBeTruthy();
  await user.click(alert.getByRole('button', { name: 'Повторить' }));
  expect(await screen.findByRole('button', { name: /^Прибыль:/ })).toBeTruthy();
});

it('keeps closing inventory available when the selected period has no sales', async () => {
  show('/?to=2026-12-04', () =>
    Response.json({
      ...summary,
      sales_count: 0,
      revenue: 0,
      cogs: 0,
      expenses: { commission: 0, ads: 0, logistics: 0, total: 0 },
      profit: 0,
      margin_pct: null,
    }),
  );
  expect(await screen.findByText(/нет продаж/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Показать весь период' })).toBeTruthy();
  expect(screen.getByRole('button', { name: /Деньги в остатках/ })).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
});
