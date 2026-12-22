/** App-wide constants. Environment variables are read here and in api/client.ts only. */
import type { Period } from './types';

/** Versioned API prefix; relative so nginx / the Vite proxy can route it. */
export const API_PREFIX = '/api/v1';

/** The demo dataset lives in December 2026. */
export const DECEMBER_PERIOD: Period = { from: '2026-12-01', to: '2026-12-31' };

/** Length of the "last N days" preset, inclusive of the anchor day. */
export const LAST_DAYS_WINDOW = 7;

/** Margin thresholds (percent) for green / amber / red highlighting. */
export const MARGIN_GOOD_PCT = 20;
export const MARGIN_WARN_PCT = 10;

/** URL search param names: period and drill-down state are shareable via link. */
export const URL_PARAM = { FROM: 'from', TO: 'to', KPI: 'kpi', SALE: 'sale' } as const;

/** Data stays fresh for this long before a background refetch. */
export const STALE_TIME_MS = 30_000;

/** Toast lifetimes. */
export const TOAST_MS = 4_000;
export const TOAST_ERROR_MS = 7_000;
