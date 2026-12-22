/** Decouple operation feedback from the lifetime of a routed page. */
import { createContext, useContext } from 'react';
export type Notify = (text: string, tone?: 'info' | 'error') => void;
export const ToastContext = createContext<Notify | null>(null);

/** Use one announcement region even when navigating during a mutation. */
export function useToast(): Notify {
  const notify = useContext(ToastContext);
  if (notify === null) throw new Error('ToastContext provider is missing');
  return notify;
}
