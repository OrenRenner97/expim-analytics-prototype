/** Titled content card used for every dashboard section. */
import type { ReactNode } from 'react';
import ui from './ui.module.css';

/** Props of {@link Card}. */
export interface CardProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** Section card with a heading. */
export function Card({ title, subtitle, actions, children }: CardProps) {
  return (
    <section className={ui.card} aria-label={title}>
      <header className={ui.cardHead}>
        <h2 className={ui.cardTitle}>{title}</h2>
        {subtitle && <span className={ui.cardSubtitle}>{subtitle}</span>}
        {actions && <div className={ui.cardActions}>{actions}</div>}
      </header>
      {children}
    </section>
  );
}
