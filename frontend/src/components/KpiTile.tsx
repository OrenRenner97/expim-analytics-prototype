/** KPI tile: one headline number that opens its drill-down ("where did this number come from"). */
import s from './KpiTile.module.css';

/** Props of {@link KpiTile}. */
export interface KpiTileProps {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'profit' | 'loss' | 'stock';
  onOpen?: () => void;
}

/** Clickable KPI tile. */
export function KpiTile({ label, value, hint, tone = 'default', onOpen }: KpiTileProps) {
  return (
    <button
      type="button"
      className={`${s.tile} ${tone === 'default' ? '' : s[tone]}`}
      onClick={onOpen}
      disabled={!onOpen}
      aria-label={`${label}: ${value}. Подробнее`}
    >
      <span className={s.label}>{label}</span>
      <span className={s.value}>{value}</span>
      {hint && <span className={s.hint}>{hint}</span>}
      {onOpen && (
        <span className={s.more} aria-hidden="true">
          Из чего сложилось →
        </span>
      )}
    </button>
  );
}
