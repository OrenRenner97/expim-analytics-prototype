/** Reconcile every cached period after resetDemo changes the ledger. */
import { resetDemo } from '../api/demo';
import { useWrite, type MutationResult } from './useData';

export type UseResetDemoResult = MutationResult<void, void>;
/** Surface field errors alongside the rejected operation for inline recovery. */
export function useResetDemo(): UseResetDemoResult {
  return useWrite<void, void>(() => resetDemo());
}
