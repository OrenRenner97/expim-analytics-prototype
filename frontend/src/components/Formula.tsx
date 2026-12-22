/** Highlighted "how the number is computed" box at the top of every drill-down. */
import type { ReactNode } from 'react';
import s from './Breakdown.module.css';

/** Props of {@link Formula}. */
export interface FormulaProps {
  /** First line: the number itself. */
  headline: ReactNode;
  /** Following lines: the equation with real figures. */
  children?: ReactNode;
}

/** Formula box. */
export function Formula({ headline, children }: FormulaProps) {
  return (
    <div className={s.formula}>
      <div className={s.headline}>{headline}</div>
      {children}
    </div>
  );
}
