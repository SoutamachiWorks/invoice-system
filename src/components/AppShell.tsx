import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  ReceiptText,
  Users,
  FileSpreadsheet,
  Sun,
  Moon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Store,
  BookOpen,
} from 'lucide-react';
import type { AppRoute, StoreProfile, ThemeMode } from '../types';
import { SyncStatusBar } from './SyncStatusBar';
import { Modal } from './Modal';
import { Button } from './Button';

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  userEmail: string;
  onLogout: () => void;
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  onSyncNow: () => void;
  storeProfile: StoreProfile;
  onSaveStoreProfile: (profile: StoreProfile) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Ringkasan', shortLabel: 'Ringkas', icon: LayoutDashboard },
  { id: 'invoices', label: 'Nota Order', shortLabel: 'Nota', icon: ReceiptText },
  { id: 'customers', label: 'Pelanggan', shortLabel: 'Pelanggan', icon: Users },
  { id: 'reports', label: 'Laporan Excel', shortLabel: 'Laporan', icon: FileSpreadsheet },
];

export function AppShell({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  userEmail,
  onLogout,
  isOnline,
  pendingCount,
  isSyncing,
  syncError,
  lastSyncedAt,
  onSyncNow,
  storeProfile,
  onSaveStoreProfile,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [draftProfile, setDraftProfile] = useState<StoreProfile>(storeProfile);

  const openStoreModal = () => {
    setDraftProfile(storeProfile);
    setStoreModalOpen(true);
  };

  const handleStoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveStoreProfile({
      name: draftProfile.name.trim() || 'PAGARO',
      tagline: draftProfile.tagline.trim() || 'Konveksi Sablon, Jersey & Bordir',
      phone: draftProfile.phone.trim(),
      address: draftProfile.address.trim(),
      bankInfo: draftProfile.bankInfo.trim(),
    });
    setStoreModalOpen(false);
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Navigasi utama"
        className={`no-print hidden lg:flex lg:flex-col lg:shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-[width] duration-150 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="pagaro-brand-gradient text-white px-4 py-4 flex items-center justify-between gap-2">
          {!sidebarCollapsed ? (
            <div className="min-w-0">
              <p className="text-lg font-extrabold tracking-tight leading-none truncate">
                {storeProfile.name}
              </p>
              <p className="text-[11px] text-red-100/90 mt-1 truncate">
                Nota Konveksi
              </p>
            </div>
          ) : (
            <span className="text-lg font-extrabold tracking-tight mx-auto" aria-label="Pagaro">
              P
            </span>
          )}

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-expanded={!sidebarCollapsed}
            aria-label={sidebarCollapsed ? 'Perlebar sidebar' : 'Perkecil sidebar'}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {!sidebarCollapsed && (
            <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
              Operasional Kasir
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={sidebarCollapsed ? item.label : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-red-700 text-white font-semibold shadow-sm'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-default)] space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            aria-current={route === 'guide' ? 'page' : undefined}
            aria-label="Panduan Pemakaian"
            title={sidebarCollapsed ? 'Panduan Pemakaian' : undefined}
            className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm font-medium transition-colors ${
              route === 'guide'
                ? 'bg-red-700 text-white font-semibold shadow-sm'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span className="truncate">Panduan</span>}
          </button>

          <button
            type="button"
            onClick={openStoreModal}
            aria-label="Info Kop Nota Toko"
            title={sidebarCollapsed ? 'Info Kop Nota Toko' : undefined}
            className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Store className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span className="truncate">Info Kop Nota</span>}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
            title={sidebarCollapsed ? (theme === 'dark' ? 'Mode Terang' : 'Mode Gelap') : undefined}
            className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] ${
              sidebarCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            {!sidebarCollapsed && (
              <span className="truncate">{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
            )}
          </button>

          <div className="pt-1.5 border-t border-[var(--border-default)]">
            {!sidebarCollapsed && (
              <p className="px-3 pb-1 text-xs text-[var(--text-secondary)] truncate" title={userEmail}>
                {userEmail}
              </p>
            )}
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari akun"
              title={sidebarCollapsed ? 'Keluar' : undefined}
              className={`w-full min-h-11 flex items-center gap-3 px-3 rounded-lg text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 ${
                sidebarCollapsed ? 'justify-center px-0' : ''
              }`}
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed && <span>Keluar</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="no-print lg:hidden pagaro-brand-gradient-horizontal text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight leading-none truncate">
              {storeProfile.name}
            </p>
            <p className="text-[11px] text-red-100/90 mt-0.5 truncate">Kasir Konveksi</p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              aria-current={route === 'guide' ? 'page' : undefined}
              aria-label="Panduan pemakaian aplikasi"
              className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-white/90 ${
                route === 'guide' ? 'bg-white/25' : 'hover:bg-white/15'
              }`}
            >
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openStoreModal}
              aria-label="Ubah info kop nota toko"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
            >
              <Store className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari akun"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <SyncStatusBar
          isOnline={isOnline}
          pendingCount={pendingCount}
          isSyncing={isSyncing}
          lastError={syncError}
          lastSyncedAt={lastSyncedAt}
          onSyncNow={onSyncNow}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-3 py-4 sm:px-6 sm:py-6 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-default)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-red-700 text-white font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Store Kop Nota Settings Modal */}
      <Modal
        open={storeModalOpen}
        onClose={() => setStoreModalOpen(false)}
        title="Info Kop Nota Toko"
        subtitle="Informasi ini dicetak di bagian atas gambar PNG dan PDF nota."
      >
        <form onSubmit={handleStoreSubmit} className="space-y-4">
          <div>
            <label htmlFor="store-name" className="block text-sm font-medium mb-1">
              Nama Toko
            </label>
            <input
              id="store-name"
              type="text"
              required
              value={draftProfile.name}
              onChange={(e) => setDraftProfile((p) => ({ ...p, name: e.target.value }))}
              placeholder="PAGARO"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="store-tagline" className="block text-sm font-medium mb-1">
              Layanan / Subjudul
            </label>
            <input
              id="store-tagline"
              type="text"
              value={draftProfile.tagline}
              onChange={(e) => setDraftProfile((p) => ({ ...p, tagline: e.target.value }))}
              placeholder="Konveksi Sablon, Jersey & Bordir"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="store-phone" className="block text-sm font-medium mb-1">
              Nomor WhatsApp Toko
            </label>
            <input
              id="store-phone"
              type="tel"
              value={draftProfile.phone}
              onChange={(e) => setDraftProfile((p) => ({ ...p, phone: e.target.value }))}
              placeholder="08xx-xxxx-xxxx"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="store-address" className="block text-sm font-medium mb-1">
              Alamat Toko
            </label>
            <textarea
              id="store-address"
              rows={2}
              value={draftProfile.address}
              onChange={(e) => setDraftProfile((p) => ({ ...p, address: e.target.value }))}
              placeholder="Alamat singkat bengkel / toko konveksi"
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="store-bank" className="block text-sm font-medium mb-1">
              Info Rekening Pembayaran (Opsional)
            </label>
            <input
              id="store-bank"
              type="text"
              value={draftProfile.bankInfo}
              onChange={(e) => setDraftProfile((p) => ({ ...p, bankInfo: e.target.value }))}
              placeholder="Contoh: BCA 1234567890 a.n. Pagaro"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setStoreModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary">
              Simpan Info Kop
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
