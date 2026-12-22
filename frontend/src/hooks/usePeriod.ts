/** Keep period navigation shareable without discarding drawer parameters. */
import { useSearchParams } from 'react-router-dom';
import { periodFromParams, applyPeriodToParams } from '../lib/period';
import type { Period } from '../types';

export interface UsePeriodResult {
  period: Period;
  setPeriod: (period: Period) => void;
}
/** Treat browser history as the single source of date bounds. */
export function usePeriod(): UsePeriodResult {
  const [params, setParams] = useSearchParams();
  return {
    period: periodFromParams(params),
    setPeriod: (period) => setParams((previous) => applyPeriodToParams(previous, period)),
  };
}
