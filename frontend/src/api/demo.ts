/** Wire contract for demo under the shared versioned API prefix. */
import { request } from './client';
/** The reset endpoint acknowledges the transaction without a JSON payload. */
export function resetDemo(signal?: AbortSignal) {
  return request<void>('/demo/reset', { method: 'POST', signal });
}
