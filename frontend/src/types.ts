/** Shared primitive aliases used by every layer. */

/** Money amount in rubles as returned by the API (2 decimals). */
export type Rubles = number;

/** Calendar date in ISO format: YYYY-MM-DD. */
export type IsoDate = string;

/** Inclusive date range; a missing bound means "unbounded". */
export interface Period {
  from?: IsoDate;
  to?: IsoDate;
}
