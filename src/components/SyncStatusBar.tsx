import { RefreshCw, Wifi, WifiOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

interface SyncStatusBarProps {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastError: string | null;
  lastSyncedAt: string | null;
  onSyncNow: () => void;
}

export function SyncStatusBar({
  isOnline,
  pendingCount,
  isSyncing,
  lastError,
  lastSyncedAt,
  onSyncNow,
}: SyncStatusBarProps) {
  const formattedTime = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  return (
    <div className="no-print border-b border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2 max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isOnline
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          <span className="text-[var(--text-secondary)] tabular-nums">
            {pendingCount > 0 ? (
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                {pendingCount} perubahan menunggu sync
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Semua data tersinkron{formattedTime ? ` (${formattedTime})` : ''}</span>
              </span>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSyncNow}
            disabled={!isOnline || isSyncing}
            className="min-h-9 px-3 text-xs sm:text-sm"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sync Sekarang'}</span>
          </Button>
        </div>
      </div>

      {lastError && (
        <div
          role="alert"
          className="mt-2 max-w-6xl mx-auto flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-1.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lastError}</span>
        </div>
      )}
    </div>
  );
}
