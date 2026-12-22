/** Period filter: two date inputs and preset chips. Stateless: the page keeps the period in the URL. */
import { isSamePeriod, type PresetOption } from '../lib/period';
import type { Period } from '../types';
import s from './PeriodFilter.module.css';

/** Props of {@link PeriodFilter}. */
export interface PeriodFilterProps {
  period: Period;
  presets: readonly PresetOption[];
  onChange: (p: Period) => void;
}

/** Date range picker with presets. */
export function PeriodFilter({ period, presets, onChange }: PeriodFilterProps) {
  return (
    <div className={s.root} role="group" aria-label="Период">
      <label className={s.field} htmlFor="period-from">
        С
        <input
          id="period-from"
          className={s.input}
          type="date"
          value={period.from ?? ''}
          max={period.to}
          onChange={(e) => onChange({ ...period, from: e.target.value || undefined })}
        />
      </label>
      <label className={s.field} htmlFor="period-to">
        По
        <input
          id="period-to"
          className={s.input}
          type="date"
          value={period.to ?? ''}
          min={period.from}
          onChange={(e) => onChange({ ...period, to: e.target.value || undefined })}
        />
      </label>
      <div className={s.presets}>
        {presets.map((p) => {
          const active = isSamePeriod(p.period, period);
          return (
            <button
              key={p.id}
              type="button"
              className={`${s.chip} ${active ? s.active : ''}`}
              aria-pressed={active}
              title={p.hint}
              onClick={() => onChange(p.period)}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
