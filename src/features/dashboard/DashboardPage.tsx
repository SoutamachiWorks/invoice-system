import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, FileSpreadsheet, ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../../lib/db';
import { exportMonthlyExcel } from '../../lib/excel';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import {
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
    const allPay = payments ?? [];

    const monthInvoices = allInv.filter((inv) => inv.order_date.startsWith(monthPrefix));
    const monthPayments = allPay.filter((p) => p.payment_date.startsWith(monthPrefix));

    const totalOmzet = monthInvoices.reduce((sum, inv) => sum + inv.total_amount, 0);
    const totalCashflow = monthPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalPiutang = monthInvoices.reduce(
      (sum, inv) => sum + Math.max(0, inv.total_amount - inv.paid_amount),
      0
    );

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
      activeProduction,
      unpaidList,
    };
  }, [invoices, payments, monthPrefix]);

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

  const isLoading = invoices === undefined || payments === undefined;

  return (
    <div className="space-y-6">
      {/* Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Ringkasan Kasir</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Pantau omzet, uang masuk, piutang, dan antrean produksi aktif.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-l-lg hover:bg-[var(--bg-subtle)]"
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
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-r-lg hover:bg-[var(--bg-subtle)]"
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

      {/* 3 Primary Summary Cards */}
      {isLoading ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
          Menghitung ringkasan transaksi bulan ini...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Focal KPI: Omzet Bulan Ini */}
          <div className="pagaro-brand-gradient text-white rounded-xl p-5 flex flex-col justify-between gap-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-red-100">
              Total Omzet Bulan Ini
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight">
              {formatRupiah(summary.totalOmzet)}
            </p>
            <p className="text-xs text-red-100/90 tabular-nums">
              Dari {summary.monthInvoiceCount} nota order di {formatMonthYearId(year, month)}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Total Uang Masuk (Cashflow)
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight">
              {formatRupiah(summary.totalCashflow)}
            </p>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {summary.monthPaymentCount} transaksi pembayaran diterima
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Total Sisa Piutang
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-red-700 dark:text-red-400 tabular-nums tracking-tight">
              {formatRupiah(summary.totalPiutang)}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Sisa tagihan belum lunas dari order bulan ini
            </p>
          </div>
        </div>
      )}

      {/* Quick Excel Bar */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active Production Queue */}
        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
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
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-subtle)]/60 flex items-center justify-between gap-3 transition-colors"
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
        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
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
                    className="w-full text-left px-4 py-3 hover:bg-[var(--bg-subtle)]/60 flex items-center justify-between gap-3 transition-colors"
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
