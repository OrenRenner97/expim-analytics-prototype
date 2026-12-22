/** Margin percentage as a coloured pill (green ≥ 20 %, amber ≥ 10 %, red below). */
import { formatPct, marginTone } from '../lib/format';
import ui from './ui.module.css';

/** Props of {@link MarginBadge}. */
export interface MarginBadgeProps {
  value: number | null | undefined;
}

/** Margin pill; «—» when revenue is zero. */
export function MarginBadge({ value }: MarginBadgeProps) {
  return <span className={`${ui.badge} ${ui[marginTone(value)]}`}>{formatPct(value)}</span>;
}
