/** Empty state: explains why there is nothing and offers the next step. */
import type { ReactNode } from 'react';
import s from './States.module.css';

/** Props of {@link EmptyState}. */
export interface EmptyStateProps {
  text: string;
  action?: ReactNode;
}

/** Empty-data placeholder with a call to action. */
export function EmptyState({ text, action }: EmptyStateProps) {
  return (
    <div className={s.empty}>
      <p>{text}</p>
      {action}
    </div>
  );
}
