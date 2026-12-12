import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

/**
 * Reusable accessible banner for API errors and confirmation messages.
 */
export default function AlertBanner({ type = 'error', message, onDismiss, onRetry }) {
  if (!message) return null;

  const isError = type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
        isError
          ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
        )}
        <span>{message}</span>
      </div>

      <div className="flex items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs font-medium opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

