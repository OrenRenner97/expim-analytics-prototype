/** Error state: user-facing text, optional request id for support, and a recovery action. */
import { Button } from './Button';
import s from './States.module.css';

/** Props of {@link ErrorBox}. */
export interface ErrorBoxProps {
  message: string;
  requestId?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Error banner with «Повторить». */
export function ErrorBox({ message, requestId, onRetry, retryLabel = 'Повторить' }: ErrorBoxProps) {
  return (
    <div className={s.error} role="alert">
      <span className={s.errorText}>
        {message}
        {requestId && <small className={s.requestId}>Код запроса для поддержки: {requestId}</small>}
      </span>
      {onRetry && <Button onClick={onRetry}>{retryLabel}</Button>}
    </div>
  );
}
