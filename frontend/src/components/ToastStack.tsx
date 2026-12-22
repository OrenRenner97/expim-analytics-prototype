/** Stack of transient notifications. Stateless: the app shell owns the list and timers. */
import s from './ToastStack.module.css';

/** One notification. */
export interface ToastItem {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

/** Props of {@link ToastStack}. */
export interface ToastStackProps {
  items: readonly ToastItem[];
  onDismiss: (id: number) => void;
}

/** Renders toasts in a polite live region (errors are assertive). */
export function ToastStack({ items, onDismiss }: ToastStackProps) {
  return (
    <div className={s.stack} aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className={`${s.toast} ${t.tone === 'error' ? s.error : ''}`}
          role={t.tone === 'error' ? 'alert' : 'status'}
        >
          <span className={s.text}>{t.text}</span>
          <button
            type="button"
            className={s.close}
            aria-label="Скрыть уведомление"
            onClick={() => onDismiss(t.id)}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
