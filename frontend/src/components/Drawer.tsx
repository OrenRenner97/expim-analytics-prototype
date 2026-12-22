/** Side panel for drill-downs: full screen on phones, right-hand sheet from 768px. Esc closes. */
import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import s from './Overlay.module.css';

/** Props of {@link Drawer}. */
export interface DrawerProps {
  title: string;
  onClose: () => void;
  /** Shows a back arrow (e.g. from a sale back to the KPI list). */
  onBack?: () => void;
  children: ReactNode;
}

/** Modal side drawer. */
export function Drawer({ title, onClose, onBack, children }: DrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <button
        type="button"
        className={s.overlay}
        aria-label="Закрыть панель"
        tabIndex={-1}
        onClick={onClose}
      />
      <aside className={s.drawer} role="dialog" aria-modal="true" aria-label={title}>
        <div className={s.head}>
          {onBack && (
            <Button variant="icon" onClick={onBack} aria-label="Назад">
              ←
            </Button>
          )}
          <h2 className={s.title}>{title}</h2>
          <Button variant="icon" ref={closeRef} onClick={onClose} aria-label="Закрыть">
            ✕
          </Button>
        </div>
        <div className={s.body}>{children}</div>
      </aside>
    </>
  );
}
