import {
  RefreshCw,
  Wifi,
  WifiOff,
  AlertCircle,
  CheckCircle2,
  Home,
  ChevronRight,
  User,
} from 'lucide-react';
import { Button } from './Button';

interface SyncStatusBarProps {
  pageTitle: string;
  userEmail: string;
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  lastError: string | null;
  lastSyncedAt: string | null;
  onSyncNow: () => void;
  onGoHome: () => void;
}

export function SyncStatusBar({
  pageTitle,
  userEmail,
  isOnline,
  pendingCount,
  isSyncing,
  lastError,
  lastSyncedAt,
  onSyncNow,
  onGoHome,
}: SyncStatusBarProps) {
  const formattedTime = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  return (
    <div className="no-print border-b border-[var(--border-default)] bg-[var(--bg-canvas)] px-3.5 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Breadcrumb (desktop) + Online/Sync status */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm min-w-0">
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mr-2 pr-3 border-r border-[var(--border-default)]">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Ke halaman Ringkasan"
              className="inline-flex items-center hover:text-[var(--text-primary)]"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span>Pagaro</span>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span className="font-semibold text-[var(--text-primary)]">{pageTitle}</span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isOnline
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          <span className="text-[var(--text-secondary)] tabular-nums text-xs">
            {pendingCount > 0 ? (
              <span className="font-semibold text-amber-800 dark:text-amber-300">
                {pendingCount} perubahan menunggu sync
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Tersinkron{formattedTime ? ` ${formattedTime}` : ''}</span>
              </span>
            )}
          </span>
        </div>

        {/* Right: Sync Button + Admin Chip */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSyncNow}
            disabled={!isOnline || isSyncing}
            className="min-h-9 px-3 text-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sync Sekarang'}</span>
          </Button>

          <div
            className="hidden sm:inline-flex items-center gap-2 min-h-9 px-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] max-w-[190px]"
            title={userEmail}
          >
            <User className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
            <span className="truncate font-medium text-[var(--text-primary)]">{userEmail}</span>
          </div>
        </div>
      </div>

      {lastError && (
        <div
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-[10px] bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/35 px-3 py-1.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{lastError}</span>
        </div>
      )}
    </div>
  );
}
