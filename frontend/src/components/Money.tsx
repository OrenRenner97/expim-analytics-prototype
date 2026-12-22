/** Money amount; profit/loss variants carry a sign so they are not distinguished by colour alone. */
import { formatMoney, formatSignedMoney, profitTone } from '../lib/format';
import ui from './ui.module.css';

/** Props of {@link Money}. */
export interface MoneyProps {
  value: number | null | undefined;
  /** Render as profit/loss: explicit «+»/«−» and semantic colour. */
  signed?: boolean;
}

/** Formatted ruble amount. */
export function Money({ value, signed = false }: MoneyProps) {
  if (!signed) return <span className={ui.amount}>{formatMoney(value)}</span>;
  const tone = profitTone(value);
  return (
    <span className={`${ui.amount} ${ui[tone]}`}>
      {formatSignedMoney(value)}
      {tone === 'loss' && <span className="visually-hidden"> (убыток)</span>}
    </span>
  );
}
