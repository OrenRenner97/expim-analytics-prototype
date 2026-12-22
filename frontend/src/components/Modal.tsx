/** Modal built on native <dialog>: focus trap, Esc and backdrop come from the browser. */
import { useEffect, useRef, type ReactNode } from 'react';
import s from './Overlay.module.css';

/** Props of {@link Modal}. */
export interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Modal dialog, open while mounted. */
export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    // jsdom has no showModal; the dialog is still rendered via the `open` fallback.
    if (dlg && !dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
    return () => {
      if (dlg?.open) dlg.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className={s.dialogBody}>
        <h2 id="modal-title" className={s.dialogTitle}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}
