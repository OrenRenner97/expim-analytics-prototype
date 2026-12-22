/** Keep global controls available without tying the layout to query state. */
import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { MarketplaceCode } from '../enums';
import { applyPeriodToParams } from '../lib/period';
import { Button } from './Button';
import { ErrorBox } from './ErrorBox';
import { Modal } from './Modal';
import { PeriodFilter, type PeriodFilterProps } from './PeriodFilter';
import s from './AppLayout.module.css';

interface AppLayoutProps extends PeriodFilterProps {
  children: ReactNode;
  onSync: (code: MarketplaceCode) => Promise<void>;
  onReset: () => Promise<void>;
  busy: boolean;
  error: string | null;
  requestId: string | null;
  onDismiss: () => void;
}
const sections = [
  ['/', 'Обзор'],
  ['/sales', 'Продажи'],
  ['/stock', 'Остатки'],
  ['/purchases', 'Поступления'],
] as const;

/** Preserve only the shared period when switching sections, leaving drill-downs behind. */
export function AppLayout({
  children,
  period,
  presets,
  onChange,
  onSync,
  onReset,
  busy,
  error,
  requestId,
  onDismiss,
}: AppLayoutProps) {
  const [confirm, setConfirm] = useState(false);
  const search = applyPeriodToParams(new URLSearchParams(), period).toString();
  return (
    <div className={s.shell}>
      <header className={s.header}>
        <h1 className={s.title}>
          <span>EXPIM</span> — управленческая аналитика
        </h1>
        <nav aria-label="Основные разделы" className={s.nav}>
          {sections.map(([pathname, label]) => (
            <NavLink key={pathname} to={{ pathname, search }} end>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <div className={s.tools}>
        <PeriodFilter period={period} presets={presets} onChange={onChange} />
        <div className={s.actions} aria-busy={busy}>
          <Button disabled={busy} onClick={() => onSync(MarketplaceCode.OZON)}>
            Синхронизировать Ozon
          </Button>
          <Button disabled={busy} onClick={() => onSync(MarketplaceCode.WB)}>
            Синхронизировать WB
          </Button>
          <Button disabled={busy} variant="danger" onClick={() => setConfirm(true)}>
            Сбросить демо-данные
          </Button>
        </div>
      </div>
      {error && <ErrorBox message={error} requestId={requestId} onRetry={onDismiss} retryLabel="Закрыть" />}
      <main className={s.main}>{children}</main>
      {confirm && (
        <Modal title="Восстановить демо-данные?" onClose={() => setConfirm(false)}>
          <p>
            Добавленные поступления, продажи и результаты синхронизации будут удалены. Это действие нельзя
            отменить.
          </p>
          <div className={s.confirm}>
            <Button onClick={() => setConfirm(false)}>Отмена</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                setConfirm(false);
                void onReset();
              }}
            >
              Восстановить
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
