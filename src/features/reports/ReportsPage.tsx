import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileSpreadsheet, Check } from 'lucide-react';
import { db } from '../../lib/db';
import { exportMonthlyExcel } from '../../lib/excel';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import {
  formatDateId,
  formatMonthYearId,
  formatRupiah,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
} from '../../utils/format';

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function ReportsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [sheetTab, setSheetTab] = useState<'cashflow' | 'orders'>('cashflow');
  const [exporting, setExporting] = useState(false);
  const [exportedFile, setExportedFile] = useState<string | null>(null);

  const customers = useLiveQuery(
    () => db.customers.filter((c) => !c.deleted_at).toArray(),
    []
  );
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

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;

  const data = useMemo(() => {
    const customerMap = new Map((customers ?? []).map((c) => [c.id, c]));
    const invoiceMap = new Map((invoices ?? []).map((inv) => [inv.id, inv]));
    const itemSummaryMap = new Map<string, string>();
    const grouped = new Map<string, string[]>();
    for (const it of items ?? []) {
      const list = grouped.get(it.invoice_id) ?? [];
      list.push(`${it.item_name} (${it.qty} pcs)`);
      grouped.set(it.invoice_id, list);
    }
    for (const [invId, list] of grouped.entries()) {
      itemSummaryMap.set(invId, list.join(', '));
    }

    const monthPayments = (payments ?? [])
      .filter((p) => p.payment_date.startsWith(monthPrefix))
      .sort((a, b) => a.payment_date.localeCompare(b.payment_date));

    const monthInvoices = (invoices ?? [])
      .filter((inv) => inv.order_date.startsWith(monthPrefix))
      .sort((a, b) => a.order_date.localeCompare(b.order_date));

    const totalCashflow = monthPayments.reduce((s, p) => s + p.amount, 0);
    const totalOmzet = monthInvoices.reduce((s, inv) => s + inv.total_amount, 0);
    const totalPaid = monthInvoices.reduce((s, inv) => s + inv.paid_amount, 0);
    const totalRemaining = monthInvoices.reduce(
      (s, inv) => s + Math.max(0, inv.total_amount - inv.paid_amount),
      0
    );

    return {
      customerMap,
      invoiceMap,
      itemSummaryMap,
      monthPayments,
      monthInvoices,
      totalCashflow,
      totalOmzet,
      totalPaid,
      totalRemaining,
    };
  }, [customers, invoices, items, payments, monthPrefix]);

  const yearOptions = useMemo(() => {
    const base = now.getFullYear();
    return [base - 2, base - 1, base, base + 1];
  }, [now]);

  const handleExport = async () => {
    setExporting(true);
    setExportedFile(null);
    try {
      const fileName = await exportMonthlyExcel(year, month);
      setExportedFile(fileName);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Laporan Excel Bulanan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Pratinjau dan unduh laporan kas serta rekap piutang dalam format .xlsx.
          </p>
        </div>
        <Button variant="primary" onClick={handleExport} disabled={exporting}>
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
          <span>
            {exporting
              ? 'Membuat file Excel...'
              : `Download Laporan_Konveksi_${monthPrefix}.xlsx`}
          </span>
        </Button>
      </div>

      {exportedFile && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>File {exportedFile} berhasil diunduh.</span>
        </div>
      )}

      {/* Period Filter & Sheet Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select
            aria-label="Pilih bulan laporan"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm font-medium"
          >
            {MONTHS.map((label, idx) => (
              <option key={label} value={idx + 1}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Pilih tahun laporan"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm font-medium tabular-nums"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div role="tablist" aria-label="Pilih sheet laporan" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={sheetTab === 'cashflow'}
            onClick={() => setSheetTab('cashflow')}
            className={`min-h-11 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              sheetTab === 'cashflow'
                ? 'bg-red-700 text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Sheet 1: Uang Masuk ({data.monthPayments.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={sheetTab === 'orders'}
            onClick={() => setSheetTab('orders')}
            className={`min-h-11 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              sheetTab === 'orders'
                ? 'bg-red-700 text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Sheet 2: Rekap Order ({data.monthInvoices.length})
          </button>
        </div>
      </div>

      {/* Preview Tables */}
      {sheetTab === 'cashflow' ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm">
              Uang Masuk (Cashflow) - {formatMonthYearId(year, month)}
            </h2>
            <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
              Total: {formatRupiah(data.totalCashflow)}
            </p>
          </div>

          {data.monthPayments.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              Belum ada pembayaran masuk pada periode {formatMonthYearId(year, month)}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-default)]">
                    <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                    <th className="py-2.5 px-3 font-semibold">No Nota</th>
                    <th className="py-2.5 px-3 font-semibold">Pelanggan</th>
                    <th className="py-2.5 px-3 font-semibold">Jenis</th>
                    <th className="py-2.5 px-3 font-semibold">Metode</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {data.monthPayments.map((p) => {
                    const inv = data.invoiceMap.get(p.invoice_id);
                    const cust = inv ? data.customerMap.get(inv.customer_id) : undefined;
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                          {formatDateId(p.payment_date)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-code whitespace-nowrap">
                          {inv?.invoice_number ?? '-'}
                        </td>
                        <td className="py-2.5 px-3 font-medium">{cust?.name ?? '-'}</td>
                        <td className="py-2.5 px-3">
                          <Badge tone="neutral">{PAYMENT_TYPE_LABELS[p.payment_type]}</Badge>
                        </td>
                        <td className="py-2.5 px-3">{PAYMENT_METHOD_LABELS[p.payment_method]}</td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                          {formatRupiah(p.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm">
              Rekap Order & Piutang - {formatMonthYearId(year, month)}
            </h2>
            <div className="flex flex-wrap gap-3 text-xs sm:text-sm font-bold tabular-nums">
              <span>Omzet: {formatRupiah(data.totalOmzet)}</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                Terbayar: {formatRupiah(data.totalPaid)}
              </span>
              <span className="text-red-700 dark:text-red-400">
                Piutang: {formatRupiah(data.totalRemaining)}
              </span>
            </div>
          </div>

          {data.monthInvoices.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              Belum ada order tercatat pada periode {formatMonthYearId(year, month)}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-b border-[var(--border-default)]">
                    <th className="py-2.5 px-3 font-semibold">Tgl Order</th>
                    <th className="py-2.5 px-3 font-semibold">No Nota</th>
                    <th className="py-2.5 px-3 font-semibold">Pelanggan</th>
                    <th className="py-2.5 px-3 font-semibold">Item</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Total</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Sisa</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {data.monthInvoices.map((inv) => {
                    const cust = data.customerMap.get(inv.customer_id);
                    const remaining = Math.max(0, inv.total_amount - inv.paid_amount);
                    return (
                      <tr key={inv.id}>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                          {formatDateId(inv.order_date)}
                        </td>
                        <td className="py-2.5 px-3 font-mono-code whitespace-nowrap">
                          {inv.invoice_number}
                        </td>
                        <td className="py-2.5 px-3 font-medium">{cust?.name ?? '-'}</td>
                        <td className="py-2.5 px-3 max-w-xs truncate">
                          {data.itemSummaryMap.get(inv.id) ?? '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatRupiah(inv.total_amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap text-red-700 dark:text-red-400">
                          {formatRupiah(remaining)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="text-xs">
                            {PAYMENT_STATUS_LABELS[inv.payment_status]} /{' '}
                            {PRODUCTION_STATUS_LABELS[inv.production_status]}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
