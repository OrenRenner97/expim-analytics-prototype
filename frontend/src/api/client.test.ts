/** Exercise the transport boundary using real headers and response parsing. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from './client';
import { ErrorCode } from '../enums';
import { API_PREFIX } from '../constants';

afterEach(() => vi.unstubAllGlobals());

describe('API transport', () => {
  it('forwards cancellation and omits open bounds', async () => {
    const signal = new AbortController().signal;
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ profit: 1610 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await request('/summary', { period: { to: '2026-12-07' }, signal })).toEqual({ profit: 1610 });
    const base = (import.meta.env.VITE_API_BASE ?? API_PREFIX).replace(/\/$/, '');
    expect(fetchMock).toHaveBeenCalledWith(
      base + '/summary?to=2026-12-07',
      expect.objectContaining({ method: 'GET', signal }),
    );
  });
  it('retains the business error, details and support identifier', async () => {
    const error = {
      code: ErrorCode.VALIDATION_ERROR,
      message: 'Проверьте количество',
      details: [{ field: 'qty', message: 'Укажите количество' }],
    };
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(Response.json({ error }, { status: 422, headers: { 'X-Request-ID': 'edge-42' } })),
    );
    const result = request('/sales', { method: 'POST', body: { qty: 0 } });
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ ...error, status: 422, requestId: 'edge-42' });
  });
  it('does not parse a 204 response as JSON', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(request<void>('/sales/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
  it('keeps cancellation distinct from a connection failure', async () => {
    const abort = new DOMException('Cancelled', 'AbortError');
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValueOnce(abort).mockRejectedValueOnce(new TypeError('offline')),
    );
    await expect(request('/sales')).rejects.toBe(abort);
    await expect(request('/sales')).rejects.toMatchObject({ status: 0, code: ErrorCode.NETWORK_ERROR });
  });
  it('does not leak an HTML proxy error into user messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>proxy</html>', { status: 502 })),
    );
    await expect(request('/stock')).rejects.toMatchObject({
      status: 502,
      code: ErrorCode.INTERNAL_ERROR,
      message: '',
    });
  });
});
