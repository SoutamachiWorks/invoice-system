import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { supabase } from './lib/supabase';
import { countPendingSync } from './lib/db';
import { getLastSyncedAt, syncAll } from './lib/sync';
import { loadStoreProfile, saveStoreProfile } from './utils/format';
import type { AppRoute, Invoice, StoreProfile, ThemeMode } from './types';
import { AppShell } from './components/AppShell';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { InvoicesPage } from './features/invoices/InvoicesPage';
import { CustomersPage } from './features/customers/CustomersPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { GuidePage } from './features/guide/GuidePage';
import { OnboardingModal } from './features/guide/OnboardingModal';
import { InvoiceFormModal } from './features/invoices/InvoiceFormModal';
import { InvoiceDetailModal } from './features/invoices/InvoiceDetailModal';

const THEME_STORAGE_KEY = 'pagaro_theme_v1';
const CACHED_ADMIN_KEY = 'pagaro_cached_admin_email_v1';
const ONBOARDING_SEEN_KEY = 'pagaro_onboarding_seen_v1';
const MOTION_PAUSED_KEY = 'pagaro_motion_paused_v1';

function readInitialMotionPaused(): boolean {
  try {
    return localStorage.getItem(MOTION_PAUSED_KEY) === '1';
  } catch {
    return false;
  }
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [motionPaused, setMotionPaused] = useState<boolean>(readInitialMotionPaused);
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);

  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CACHED_ADMIN_KEY);
    } catch {
      return null;
    }
  });

  const [storeProfile, setStoreProfile] = useState<StoreProfile>(loadStoreProfile);

  // Sync state
  const pendingCount = useLiveQuery(() => countPendingSync(), [], 0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const lastSyncAttemptRef = useRef<number>(0);

  // Modals
  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [preselectedCustomerId, setPreselectedCustomerId] = useState<string | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Apply ambient motion pause state to <html> (R-39 pause control)
  useEffect(() => {
    const root = document.documentElement;
    if (motionPaused) {
      root.classList.add('motion-paused');
    } else {
      root.classList.remove('motion-paused');
    }
    try {
      localStorage.setItem(MOTION_PAUSED_KEY, motionPaused ? '1' : '0');
    } catch {
      // ignore
    }
  }, [motionPaused]);

  // Network listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auth check with offline session fallback
  useEffect(() => {
    if (!supabase) {
      setAuthChecked(true);
      return;
    }

    void supabase.auth.getSession().then(({ data }) => {
      const sessionEmail = data.session?.user?.email ?? null;
      if (sessionEmail) {
        setUserEmail(sessionEmail);
        localStorage.setItem(CACHED_ADMIN_KEY, sessionEmail);
      } else if (navigator.onLine) {
        // Hanya reset jika benar-benar tidak ada session saat online
        setUserEmail(null);
        localStorage.removeItem(CACHED_ADMIN_KEY);
      }
      setAuthChecked(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUserEmail(null);
        localStorage.removeItem(CACHED_ADMIN_KEY);
      } else if (session?.user?.email) {
        setUserEmail(session.user.email);
        localStorage.setItem(CACHED_ADMIN_KEY, session.user.email);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const triggerSync = useCallback(async () => {
    if (!navigator.onLine || !userEmail) return;
    lastSyncAttemptRef.current = Date.now();
    setIsSyncing(true);
    setSyncError(null);
    const res = await syncAll();
    if (!res.ok && res.error) {
      setSyncError(res.error);
    } else if (res.syncedAt) {
      setLastSyncedAt(res.syncedAt);
    }
    setIsSyncing(false);
  }, [userEmail]);

  useEffect(() => {
    void getLastSyncedAt().then((ts) => {
      if (ts) setLastSyncedAt(ts);
    });
  }, []);

  // Auto-sync saat login/online kembali
  useEffect(() => {
    if (isOnline && userEmail) {
      void triggerSync();
    }
  }, [isOnline, userEmail, triggerSync]);

  // Auto-push otomatis 1.2 detik setelah ada perubahan lokal (nota, bayar, pelanggan, status produksi)
  useEffect(() => {
    if (!isOnline || !userEmail || pendingCount === 0) return;
    const delay = syncError ? 15000 : 1200;
    const timer = window.setTimeout(() => {
      void triggerSync();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isOnline, userEmail, pendingCount, syncError, triggerSync]);

  // Auto-pull berkala (25 detik) & saat kembali membuka tab/aplikasi agar sinkron antar perangkat
  useEffect(() => {
    if (!isOnline || !userEmail) return;

    const syncIfStale = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastSyncAttemptRef.current < 5000) return;
      void triggerSync();
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void triggerSync();
      }
    }, 25000);

    document.addEventListener('visibilitychange', syncIfStale);
    window.addEventListener('focus', syncIfStale);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', syncIfStale);
      window.removeEventListener('focus', syncIfStale);
    };
  }, [isOnline, userEmail, triggerSync]);

  // Tampilkan panduan langkah awal otomatis pada kunjungan pertama setelah login
  useEffect(() => {
    if (!userEmail) return;
    try {
      const seen = localStorage.getItem(ONBOARDING_SEEN_KEY);
      if (!seen) {
        setOnboardingOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [userEmail]);

  const markOnboardingSeen = () => {
    setOnboardingOpen(false);
    try {
      localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogout = async () => {
    if (!window.confirm('Keluar dari akun Admin Pagaro?')) return;
    localStorage.removeItem(CACHED_ADMIN_KEY);
    setUserEmail(null);
    if (supabase && navigator.onLine) {
      await supabase.auth.signOut();
    }
  };

  const handleSaveStoreProfile = (next: StoreProfile) => {
    saveStoreProfile(next);
    setStoreProfile(next);
  };

  const openNewInvoice = (customerId?: string) => {
    setEditingInvoice(null);
    setPreselectedCustomerId(customerId ?? null);
    setInvoiceFormOpen(true);
  };

  const openEditInvoice = (invoice: Invoice) => {
    setSelectedInvoiceId(null);
    setEditingInvoice(invoice);
    setPreselectedCustomerId(null);
    setInvoiceFormOpen(true);
  };

  if (!authChecked) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-page)] text-[var(--text-primary)] p-6">
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          Memeriksa sesi kasir Pagaro...
        </p>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <LoginPage
        theme={theme}
        onToggleTheme={handleToggleTheme}
        motionPaused={motionPaused}
        onToggleMotion={() => setMotionPaused((prev) => !prev)}
        isOnline={isOnline}
        onLoginSuccess={(email) => {
          localStorage.setItem(CACHED_ADMIN_KEY, email);
          setUserEmail(email);
        }}
      />
    );
  }

  return (
    <>
      <AppShell
        route={route}
        onNavigate={setRoute}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        motionPaused={motionPaused}
        onToggleMotion={() => setMotionPaused((prev) => !prev)}
        userEmail={userEmail}
        onLogout={handleLogout}
        isOnline={isOnline}
        pendingCount={pendingCount}
        isSyncing={isSyncing}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        onSyncNow={() => void triggerSync()}
        storeProfile={storeProfile}
        onSaveStoreProfile={handleSaveStoreProfile}
      >
        <div key={route} className="pagaro-view-enter">
          {route === 'dashboard' && (
            <DashboardPage
              onOpenNewInvoice={() => openNewInvoice()}
              onSelectInvoice={(id) => setSelectedInvoiceId(id)}
              onOpenReports={() => setRoute('reports')}
            />
          )}
          {route === 'invoices' && (
            <InvoicesPage
              onOpenNewInvoice={() => openNewInvoice()}
              onSelectInvoice={(id) => setSelectedInvoiceId(id)}
            />
          )}
          {route === 'customers' && (
            <CustomersPage
              onCreateInvoiceForCustomer={(customerId) => {
                setRoute('invoices');
                openNewInvoice(customerId);
              }}
            />
          )}
          {route === 'reports' && <ReportsPage />}
          {route === 'guide' && (
            <GuidePage
              onReplayOnboarding={() => setOnboardingOpen(true)}
              onGoToInvoices={() => setRoute('invoices')}
              onGoToReports={() => setRoute('reports')}
            />
          )}
        </div>
      </AppShell>

      <OnboardingModal
        open={onboardingOpen}
        onClose={markOnboardingSeen}
        onFinish={markOnboardingSeen}
      />

      <InvoiceFormModal
        open={invoiceFormOpen}
        editingInvoice={editingInvoice}
        preselectedCustomerId={preselectedCustomerId}
        onClose={() => setInvoiceFormOpen(false)}
        onSaved={(savedId) => {
          setInvoiceFormOpen(false);
          setSelectedInvoiceId(savedId);
          if (navigator.onLine) {
            void triggerSync();
          }
        }}
      />

      <InvoiceDetailModal
        invoiceId={selectedInvoiceId}
        storeProfile={storeProfile}
        onClose={() => setSelectedInvoiceId(null)}
        onEdit={openEditInvoice}
      />
    </>
  );
}

export default App;
