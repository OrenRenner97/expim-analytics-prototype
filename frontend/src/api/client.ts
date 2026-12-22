/** Keep transport failures separate from business errors and cancelled navigation. */
import { API_PREFIX } from '../constants';
import { ErrorCode, isErrorCode } from '../enums';
import { isRecord, readString } from '../lib/guards';
import { applyPeriodToParams } from '../lib/period';
import type { Period } from '../types';

const base = (import.meta.env.VITE_API_BASE ?? API_PREFIX).replace(/\/$/, '');
/** Preserve diagnostic metadata without exposing server details to the view. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details: readonly unknown[],
    readonly requestId: string | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  period?: Period;
  group?: string;
}

function failure(response: Response, payload: unknown): ApiError {
  const error = isRecord(payload) && isRecord(payload.error) ? payload.error : undefined;
  const fallback =
    response.status === 404
      ? ErrorCode.NOT_FOUND
      : response.status >= 500
        ? ErrorCode.INTERNAL_ERROR
        : ErrorCode.UNKNOWN;
  const code = isErrorCode(error?.code) ? error.code : fallback;
  return new ApiError(
    response.status,
    code,
    readString(error, 'message') ?? '',
    Array.isArray(error?.details) ? error.details : [],
    response.headers.get('x-request-id'),
  );
}

/** Pass cancellation to the network and avoid parsing empty successful responses. */
export function request<T>(path: string, options?: RequestOptions): Promise<T>;
export async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = 'GET', body, signal, period = {}, group } = options;
  const params = applyPeriodToParams(new URLSearchParams(), period);
  if (group) params.set('group', group);
  const url = base + path + (params.size ? '?' + params.toString() : '');
  try {
    const response = await fetch(url, {
      method,
      signal,
      ...(body === undefined
        ? {}
        : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    if (response.status === 204) return;
    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      if (error instanceof SyntaxError) throw failure(response, undefined);
      throw error;
    }
    if (response.ok) return payload;
    throw failure(response, payload);
  } catch (error) {
    if (
      signal?.aborted ||
      error instanceof ApiError ||
      (error instanceof Error && error.name === 'AbortError')
    )
      throw error;
    throw new ApiError(0, ErrorCode.NETWORK_ERROR, '', [], null);
  }
}
