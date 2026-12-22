// @vitest-environment jsdom
/** Exercise the complete stock screen through its HTTP boundary. */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import StockPage from './StockPage';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(stockResponse: Response) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const network = vi.fn<typeof fetch>(async (url) =>
    String(url).includes('/stock?') ? stockResponse : Response.json({ stock_value: 2800, stock_qty: 4 }),
  );
  vi.stubGlobal('fetch', network);
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={['/stock?to=2026-12-07']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <StockPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return network;
}
it('shows the closing value and opens the original purchase lot', async () => {
  const user = userEvent.setup();
  const network = show(
    Response.json([
      {
        product_id: 1,
        product_name: 'Товар А',
        qty: 1,
        value: 1000,
        avg_cost: 1000,
        lots: [{ purchase_id: 2, date: '2026-12-03', remaining_qty: 1, unit_cost: 1000, value: 1000 }],
      },
      {
        product_id: 2,
        product_name: 'Товар Б',
        qty: 3,
        value: 1800,
        avg_cost: 600,
        lots: [{ purchase_id: 3, date: '2026-12-04', remaining_qty: 3, unit_cost: 600, value: 1800 }],
      },
    ]),
  );
  expect(screen.getByRole('status', { name: 'Загрузка' })).toBeTruthy();
  const button = await screen.findByRole('button', { name: /Партии товара.*Товар А/ });
  expect(network).toHaveBeenCalledWith(expect.stringContaining('/stock?to=2026-12-07'), expect.anything());
  expect(screen.getByText('На 07.12.2026')).toBeTruthy();
  expect(await screen.findByText('2 800 ₽')).toBeTruthy();
  await user.click(button);
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByText('№2')).toBeTruthy();
  expect(dialog.getByText('03.12.2026')).toBeTruthy();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('offers a retry and a support identifier on server errors', async () => {
  show(
    Response.json(
      { error: { code: 'INTERNAL_ERROR', message: 'technical detail', details: [] } },
      { status: 500, headers: { 'x-request-id': 'req-55' } },
    ),
  );
  const alert = within(await screen.findByRole('alert'));
  expect(alert.getByText(/req-55/)).toBeTruthy();
  expect(alert.getByRole('button', { name: 'Повторить' })).toBeTruthy();
  expect(screen.queryByText('technical detail')).toBeNull();
});
it('offers to clear the cutoff for an empty inventory', async () => {
  show(Response.json([]));
  expect(await screen.findByText(/На складе нет товаров/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Сбросить период' })).toBeTruthy();
});
