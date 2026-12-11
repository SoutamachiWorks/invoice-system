import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Plus,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Wallet,
  Clock,
} from 'lucide-react';
import { db } from '../../lib/db';
import { exportMonthlyExcel } from '../../lib/excel';
import type { ItemCategory } from '../../types';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import {
  CATEGORY_LABELS,
  formatDateId,
  formatMonthYearId,
  formatRupiah,
  PAYMENT_STATUS_LABELS,
  PRODUCTION_STATUS_LABELS,
} from '../../utils/format';

interface DashboardPageProps {
  onOpenNewInvoice: () => void;
  onSelectInvoice: (invoiceId: string) => void;
  onOpenReports: () => void;
}

const CATEGORIES_ORDER: ItemCategory[] = [
  'sablon',
  'sablon_kaos',
  'jersey',
  'bordir',
  'lainnya',
];

export function DashboardPage({
  onOpenNewInvoice,
  onSelectInvoice,
  onOpenReports,
}: DashboardPageProps) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [exporting, setExporting] = useState(false);

  const invoices = useLiveQuery(
    () => db.invoices.filter((inv) => !inv.deleted_at).toArray(),
    []
  );
  const items = useLiveQuery(
    () => db.invoice_items.filter((it) => !it.deleted_at).toArray(),
    []
  );
  const payments = useLiveQuery(
    () => db.payments.filter((p) => !p.deleted_at).toArray(),
    []
  );
  const customers = useLiveQuery(
    () => db.customers.filter((c) => !c.deleted_at).toArray(),
    []
  );

  const customerMap = useMemo(
    () => new Map((customers ?? []).map((c) => [c.id, c])),
    [customers]
  );

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;

  const summary = useMemo(() => {
    const allInv = invoices ?? [];
    const allItems = items ?? [];
    const allPay = payments ?? [];

    const monthInvoices = allInv.filter((inv) => inv.order_date.startsWith(monthPrefix));
    const monthInvoiceIds = new Set(monthInvoices.map((inv) => inv.id));
    const monthPayments = allPay.filter((p) => p.payment_date.startsWith(monthPrefix));

    const totalOmzet = monthInvoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const totalCashflow = monthPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalPiutang = monthInvoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.total_amount - inv.paid_amount),
      0
    );

    const paidCount = monthInvoices.filter((i) => i.payment_status === 'paid').length;
    const dpCount = monthInvoices.filter((i) => i.payment_status === 'dp').length;
    const unpaidCount = monthInvoices.filter((i) => i.payment_status === 'unpaid').length;

    const categoryPcs: Record<ItemCategory, number> = {
      sablon: 0,
      sablon_kaos: 0,
      jersey: 0,
      bordir: 0,
      lainnya: 0,
    };

    for (const it of allItems) {
      if (monthInvoiceIds.has(it.invoice_id)) {
        const key = it.category in categoryPcs ? it.category : 'lainnya';
        categoryPcs[key] += it.qty;
      }
    }

    const maxCategoryPcs = Math.max(1, ...Object.values(categoryPcs));
    const totalCategoryPcs = Object.values(categoryPcs).reduce((a, b) => a + b, 0);

    const activeProduction = allInv
      .filter((inv) => inv.production_status !== 'picked_up')
      .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
      .slice(0, 6);

    const unpaidList = allInv
      .filter((inv) => inv.total_amount > inv.paid_amount)
      .sort((a, b) => b.order_date.localeCompare(a.order_date))
      .slice(0, 6);

    return {
      monthInvoiceCount: monthInvoices.length,
      monthPaymentCount: monthPayments.length,
      totalOmzet,
      totalCashflow,
      totalPiutang,
      paidCount,
      dpCount,
      unpaidCount,
      categoryPcs,
      maxCategoryPcs,
      totalCategoryPcs,
      activeProduction,
      unpaidList,
    };
  }, [invoices, items, payments, monthPrefix]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const handleQuickExport = async () => {
    setExporting(true);
    try {
      await exportMonthlyExcel(year, month);
    } finally {
      setExporting(false);
    }
  };

  // Ring chart geometry
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const totalStatus = summary.monthInvoiceCount;
  const paidArc = totalStatus > 0 ? (summary.paidCount / totalStatus) * circumference : 0;
  const dpArc = totalStatus > 0 ? (summary.dpCount / totalStatus) * circumference : 0;
  const unpaidArc = totalStatus > 0 ? (summary.unpaidCount / totalStatus) * circumference : 0;

  const isLoading = invoices === undefined || payments === undefined;

  return (
    <div className="space-y-5">
      {/* Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Ringkasan Kasir Pagaro
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Omzet, uang masuk, piutang, dan distribusi produksi bulan berjalan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-l-[10px] hover:bg-[var(--bg-subtle)]"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="px-3 text-sm font-semibold min-w-36 text-center">
              {formatMonthYearId(year, month)}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Bulan berikutnya"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-r-[10px] hover:bg-[var(--bg-subtle)]"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <Button variant="primary" onClick={onOpenNewInvoice}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Buat Nota</span>
          </Button>
        </div>
      </div>

      {/* 3 Primary KPI Cards */}
      {isLoading ? (
        <div className="pagaro-card p-6 text-sm text-[var(--text-secondary)]">
          Menghitung ringkasan transaksi bulan ini...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Focal KPI: Omzet Bulan Ini */}
          <div className="pagaro-card-focal text-white p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="w-9 h-9 rounded-[10px] bg-black/30 border border-white/15 inline-flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-red-200" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-red-100/90 tabular-nums">
                {summary.monthInvoiceCount} nota
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-red-100/90">Total Omzet Bulan Ini</p>
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight mt-1">
                {formatRupiah(summary.totalOmzet)}
              </p>
            </div>
          </div>

          {/* KPI 2: Cashflow */}
          <div className="pagaro-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="pagaro-icon-well">
                <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {summary.monthPaymentCount} transaksi
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Total Uang Masuk (Cashflow)
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight mt-1">
                {formatRupiah(summary.totalCashflow)}
              </p>
            </div>
          </div>

          {/* KPI 3: Piutang */}
          <div className="pagaro-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="pagaro-icon-well">
                <Clock className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {summary.dpCount + summary.unpaidCount} belum lunas
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Total Sisa Piutang
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-red-700 dark:text-red-400 tabular-nums tracking-tight mt-1">
                {formatRupiah(summary.totalPiutang)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Middle Visual Row: Real Payment Status Ring + Konveksi Category Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Ring Chart: Status Pembayaran */}
        <section className="pagaro-card p-5 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold">Status Pembayaran</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Komposisi nota di {formatMonthYearId(year, month)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenReports}
              className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
            >
              Lihat Laporan
            </button>
          </div>

          {totalStatus === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--text-secondary)]">
              Belum ada nota pada bulan ini. Buat nota pertama untuk melihat proporsi pembayaran.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
              <div className="relative w-32 h-32 shrink-0">
                <svg
                  viewBox="0 0 128 128"
                  width="128"
                  height="128"
                  className="-rotate-90"
                  role="img"
                  aria-label={`Proporsi status pembayaran: ${summary.paidCount} lunas, ${summary.dpCount} DP, ${summary.unpaidCount} belum bayar`}
                >
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-zinc-200 dark:text-zinc-800"
                  />
                  {paidArc > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="12"
                      strokeDasharray={`${paidArc} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="butt"
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out"
                    />
                  )}
                  {dpArc > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="12"
                      strokeDasharray={`${dpArc} ${circumference}`}
                      strokeDashoffset={-paidArc}
                      strokeLinecap="butt"
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out"
                    />
                  )}
                  {unpaidArc > 0 && (
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="12"
                      strokeDasharray={`${unpaidArc} ${circumference}`}
                      strokeDashoffset={-(paidArc + dpArc)}
                      strokeLinecap="butt"
                      className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                  <span className="text-xl font-extrabold leading-none">{totalStatus}</span>
                  <span className="text-[11px] text-[var(--text-secondary)] mt-0.5">nota</span>
                </div>
              </div>

              <ul className="w-full space-y-2.5 text-sm">
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                    <span>Lunas</span>
                  </span>
                  <span className="font-bold tabular-nums">{summary.paidCount} nota</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                    <span>DP</span>
                  </span>
                  <span className="font-bold tabular-nums">{summary.dpCount} nota</span>
                </li>
                <li className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" aria-hidden="true" />
                    <span>Belum Bayar</span>
                  </span>
                  <span className="font-bold tabular-nums">{summary.unpaidCount} nota</span>
                </li>
              </ul>
            </div>
          )}
        </section>

        {/* Horizontal Metallic Bars: Pesanan per Kategori */}
        <section className="pagaro-card p-5 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold">Total Produksi per Kategori</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Jumlah pcs dipesan berdasarkan kategori layanan bulan ini
              </p>
            </div>
            <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
              {summary.totalCategoryPcs} pcs
            </span>
          </div>

          {summary.totalCategoryPcs === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--text-secondary)]">
              Belum ada item pesanan tercatat pada {formatMonthYearId(year, month)}.
            </div>
          ) : (
            <div className="space-y-3">
              {CATEGORIES_ORDER.map((cat) => {
                const qty = summary.categoryPcs[cat];
                const pct = qty > 0 ? Math.max(8, Math.round((qty / summary.maxCategoryPcs) * 100)) : 0;
                return (
                  <div key={cat} className="grid grid-cols-12 items-center gap-3 text-xs sm:text-sm">
                    <span className="col-span-4 sm:col-span-3 font-medium text-[var(--text-secondary)] truncate">
                      {CATEGORY_LABELS[cat]}
                    </span>
                    <div className="col-span-8 sm:col-span-9 flex items-center gap-2.5">
                      <div className="flex-1 h-6 pagaro-bar-track overflow-hidden p-0.5">
                        {qty > 0 && (
                          <div
                            className="h-full pagaro-bar-fill transition-[width] duration-500 ease-out"
                            style={{ width: `${pct}%` }}
                          />
                        )}
                      </div>
                      <span className="w-14 text-right font-bold tabular-nums text-xs sm:text-sm">
                        {qty} pcs
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Quick Excel Bar */}
      <div className="pagaro-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="font-bold text-sm sm:text-base">
            Rekap Excel {formatMonthYearId(year, month)}
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Unduh laporan 2 sheet (Uang Masuk & Rekap Order/Piutang) kapan saja, termasuk saat offline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={onOpenReports}>
            <span>Lihat Pratinjau</span>
          </Button>
          <Button variant="primary" size="sm" onClick={handleQuickExport} disabled={exporting}>
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>{exporting ? 'Menyiapkan...' : 'Download Excel'}</span>
          </Button>
        </div>
      </div>

      {/* Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active Production Queue */}
        <section className="pagaro-card overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border-default)] flex items-center justify-between">
            <h2 className="font-bold text-sm sm:text-base">Antrean & Produksi Aktif</h2>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {summary.activeProduction.length} order
            </span>
          </div>

          {summary.activeProduction.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
              Tidak ada pesanan aktif yang sedang diproduksi.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-default)]">
              {summary.activeProduction.map((inv) => {
                const cust = customerMap.get(inv.customer_id);
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onSelectInvoice(inv.id)}
                    className="w-full min-h-14 text-left px-4 py-3 hover:bg-[var(--bg-subtle)]/70 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{cust?.name ?? 'Pelanggan'}</p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        <span className="font-mono-code">{inv.invoice_number}</span>
                        {inv.due_date ? ` | Target ${formatDateId(inv.due_date)}` : ''}
                      </p>
                    </div>
                    <Badge tone="neutral">
                      {PRODUCTION_STATUS_LABELS[inv.production_status]}
                    </Badge>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Unpaid Receivables */}
        <section className="pagaro-card overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border-default)] flex items-center justify-between">
            <h2 className="font-bold text-sm sm:text-base">Nota Belum Lunas</h2>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {summary.unpaidList.length} nota
            </span>
          </div>

          {summary.unpaidList.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--text-secondary)]">
              Semua nota saat ini sudah lunas.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-default)]">
              {summary.unpaidList.map((inv) => {
                const cust = customerMap.get(inv.customer_id);
                const remaining = Math.max(0, inv.total_amount - inv.paid_amount);
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onSelectInvoice(inv.id)}
                    className="w-full min-h-14 text-left px-4 py-3 hover:bg-[var(--bg-subtle)]/70 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{cust?.name ?? 'Pelanggan'}</p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        <span className="font-mono-code">{inv.invoice_number}</span> |{' '}
                        {PAYMENT_STATUS_LABELS[inv.payment_status]}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-red-700 dark:text-red-400 tabular-nums shrink-0">
                      {formatRupiah(remaining)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
