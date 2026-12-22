/** Footer cell for table totals, aligned like the data column above it. */
import type { ReactNode } from 'react';
import s from './DataTable.module.css';

/** Props of {@link TotalCell}. */
export interface TotalCellProps {
  children?: ReactNode;
  align?: 'left' | 'right';
  colSpan?: number;
}

/** Totals row cell. */
export function TotalCell({ children, align = 'right', colSpan }: TotalCellProps) {
  return (
    <td className={align === 'right' ? s.right : undefined} colSpan={colSpan}>
      {children}
    </td>
  );
}
