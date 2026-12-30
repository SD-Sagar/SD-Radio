import { useEffect } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { dismissToast, type ToastItem } from '../../redux/slices/uiSlice';

const TONE_MAP = {
  info: { icon: Info, border: 'border-arc/30', color: 'text-arc-bright' },
  success: { icon: CheckCircle2, border: 'border-emerald-signal/35', color: 'text-emerald-signal' },
  warning: { icon: AlertTriangle, border: 'border-amber-signal/35', color: 'text-amber-signal' },
  error: { icon: XCircle, border: 'border-rose-signal/35', color: 'text-rose-signal' },
};

function ToastRow({ toast }: { toast: ToastItem }) {
  const dispatch = useAppDispatch();
  const { icon: Icon, border, color } = TONE_MAP[toast.tone];

  useEffect(() => {
    const timer = window.setTimeout(() => dispatch(dismissToast(toast.id)), 3600);
    return () => window.clearTimeout(timer);
  }, [dispatch, toast.id]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`sd-panel sd-fade-up pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm text-ink shadow-xl max-w-[min(92vw,24rem)] ${border}`}
    >
      <Icon className={`h-4 w-4 shrink-0 ${color}`} />
      <span className="leading-snug flex-1 min-w-0 break-words">{toast.message}</span>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-lg p-1 text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useAppSelector((s) => s.ui.toasts);
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed z-50 left-1/2 -translate-x-1/2 lg:left-auto lg:right-5 lg:translate-x-0 flex flex-col items-center lg:items-end gap-2 pointer-events-none px-3 w-full lg:w-auto"
      style={{
        bottom: 'calc(var(--mobile-nav-h) + var(--mini-player-h) + var(--safe-bottom) + 0.75rem)',
      }}
    >
      {toasts.map((toast) => (
        <ToastRow key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
