import { useState } from 'react';
import { Lock, Mail, Moon, Sun, AlertCircle, WifiOff, Pause, Play } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Button } from '../../components/Button';
import type { ThemeMode } from '../../types';

interface LoginPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  motionPaused: boolean;
  onToggleMotion: () => void;
  isOnline: boolean;
  onLoginSuccess: (email: string) => void;
}

export function LoginPage({
  theme,
  onToggleTheme,
  motionPaused,
  onToggleMotion,
  isOnline,
  onLoginSuccess,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured || !supabase) {
      setError('Konfigurasi Supabase belum tersedia di .env.local.');
      return;
    }

    if (!isOnline) {
      setError('Login pertama kali membutuhkan koneksi internet. Nyalakan internet lalu coba lagi.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError('Email atau kata sandi salah. Pastikan akun Admin sudah dibuat di Supabase.');
        return;
      }

      const signedEmail = data.user?.email ?? email.trim();
      onLoginSuccess(signedEmail);
    } catch {
      setError('Gagal menghubungi server autentikasi. Periksa koneksi internet Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--bg-shell)] text-[var(--text-primary)] p-0 lg:p-3 gap-0 lg:gap-3">
      {/* Brand Panel: Pagaro Crimson-to-Obsidian */}
      <div className="pagaro-ambient-bg pagaro-brand-gradient text-white px-6 py-10 lg:py-14 lg:px-12 lg:w-[46%] lg:rounded-[18px] border-b lg:border border-red-500/30 flex flex-col justify-between overflow-hidden">
        <div className="pagaro-ambient-layer-brand" aria-hidden="true" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[9px] bg-black/35 border border-white/20 flex items-center justify-center font-extrabold text-sm">
              P
            </div>
            <span className="text-sm font-bold tracking-wider uppercase text-red-100">
              Pagaro Konveksi
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMotion}
              aria-pressed={!motionPaused}
              aria-label={motionPaused ? 'Jalankan animasi latar' : 'Jeda animasi latar'}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-[10px] bg-black/25 hover:bg-black/40 border border-white/15 text-white"
            >
              {motionPaused ? (
                <Play className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Pause className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-[10px] bg-black/25 hover:bg-black/40 border border-white/15 text-white"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-md">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            PAGARO INVOICE
          </h1>
          <p className="mt-3 text-sm sm:text-base text-red-100/90 leading-relaxed">
            Catat nota sablon, jersey, dan bordir dengan rincian ukuran lengkap, pantau DP hingga lunas, dan ekspor laporan kas bulanan.
          </p>
        </div>

        <p className="relative z-10 text-xs text-red-200/80">
          Akses khusus Admin toko. Setelah login pertama, aplikasi tetap dapat dipakai saat offline.
        </p>
      </div>

      {/* Framed Login Workspace */}
      <main className="pagaro-ambient-bg flex-1 flex items-center justify-center px-5 py-10 sm:px-8 lg:rounded-[18px] lg:border lg:border-[var(--border-default)] bg-[var(--bg-canvas)] overflow-hidden">
        <div className="pagaro-ambient-layer" aria-hidden="true" />
        <div className="relative z-10 pagaro-view-enter w-full max-w-sm pagaro-card p-6 sm:p-7">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Masuk Admin Toko</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Gunakan email dan kata sandi akun Admin Pagaro.
            </p>
          </div>

          {!isOnline && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200"
            >
              <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Koneksi internet terputus. Login baru memerlukan koneksi internet.</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-red-300 dark:border-red-500/35 bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-xs sm:text-sm text-red-800 dark:text-red-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium mb-1.5">
                Email Admin
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@toko-anda.com"
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-11 pl-10 pr-3.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-canvas)] text-sm"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
              {loading ? 'Memeriksa akun...' : 'Masuk ke Kasir'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
