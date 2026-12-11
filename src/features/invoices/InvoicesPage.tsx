import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../../lib/db';
import type { Invoice, PaymentStatus, ProductionStatus } from '../../types';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import {
  formatDateId,
  formatRupiah,
  PAYMENT_STATUS_LABELS,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_ORDER,
} from '../../utils/format';

interface InvoicesPageProps {
  onOpenNewInvoice: () => void;
  onSelectInvoice: (invoiceId: string) => void;
}

const PAGE_SIZE = 10;

export function InvoicesPage({ onOpenNewInvoice, onSelectInvoice }: InvoicesPageProps) {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [productionFilter, setProductionFilter] = useState<'all' | ProductionStatus>('all');
  const [page, setPage] = useState(1);

  const invoices = useLiveQuery(
    () =>
      db.invoices
        .filter((inv) => !inv.deleted_at)
        .reverse()
        .sortBy('order_date'),
    []
  );

  const customers = useLiveQuery(
    () => db.customers.filter((c) => !c.deleted_at).toArray(),
    []
  );

  const items = useLiveQuery(
    () => db.invoice_items.filter((it) => !it.deleted_at).toArray(),
    []
  );

  const customerMap = useMemo(
    () => new Map((customers ?? []).map((c) => [c.id, c])),
    [customers]
  );

  const itemSummaryMap = useMemo(() => {
    const map = new Map<string, string>();
    const grouped = new Map<string, string[]>();
    for (const it of items ?? []) {
      const list = grouped.get(it.invoice_id) ?? [];
      list.push(`${it.item_name} (${it.qty} pcs)`);
      grouped.set(it.invoice_id, list);
    }
    for (const [invId, list] of grouped.entries()) {
      map.set(invId, list.join(', '));
    }
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const list = (invoices ?? []).slice().sort((a, b) => {
      const dateCmp = b.order_date.localeCompare(a.order_date);
      if (dateCmp !== 0) return dateCmp;
      return b.created_at.localeCompare(a.created_at);
    });

    const q = search.trim().toLowerCase();
    return list.filter((inv) => {
      if (paymentFilter !== 'all' && inv.payment_status !== paymentFilter) return false;
      if (productionFilter !== 'all' && inv.production_status !== productionFilter) return false;
      if (!q) return true;
      const custName = customerMap.get(inv.customer_id)?.name.toLowerCase() ?? '';
      const summary = itemSummaryMap.get(inv.id)?.toLowerCase() ?? '';
      return (
        inv.invoice_number.toLowerCase().includes(q) ||
        custName.includes(q) ||
        summary.includes(q)
      );
    });
  }, [invoices, paymentFilter, productionFilter, search, customerMap, itemSummaryMap]);

  useEffect(() => {
    setPage(1);
  }, [search, paymentFilter, productionFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const paymentTone = (status: Invoice['payment_status']) =>
    status === 'paid' ? 'emerald' : status === 'dp' ? 'amber' : 'red';

  const isLoading = invoices === undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Nota Order</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Kelola pesanan sablon, jersey, bordir, status produksi, dan pembayaran.
          </p>
        </div>
        <Button variant="primary" onClick={onOpenNewInvoice}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat Nota Baru</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari nomor nota, pelanggan, atau nama pesanan"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no. nota, pelanggan, atau item..."
            className="w-full min-h-11 pl-10 pr-3.5 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            aria-label="Filter status pembayaran"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)}
            className="min-h-11 px-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="all">Semua Bayar</option>
            <option value="unpaid">Belum Bayar</option>
            <option value="dp">DP</option>
            <option value="paid">Lunas</option>
          </select>

          <select
            aria-label="Filter status produksi"
            value={productionFilter}
            onChange={(e) => setProductionFilter(e.target.value as 'all' | ProductionStatus)}
            className="min-h-11 px-3 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
          >
            <option value="all">Semua Produksi</option>
            {PRODUCTION_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {PRODUCTION_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
          Memuat daftar nota dari penyimpanan lokal...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-semibold text-base">
            {search.trim() || paymentFilter !== 'all' || productionFilter !== 'all'
              ? 'Tidak ada nota yang cocok dengan filter'
              : 'Belum ada nota order'}
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {search.trim() || paymentFilter !== 'all' || productionFilter !== 'all'
              ? 'Coba ubah kata kunci pencarian atau reset pilihan filter.'
              : 'Mulai catat pesanan pertama Anda untuk mencetak nota dan memantau produksi.'}
          </p>
          {!search.trim() && paymentFilter === 'all' && productionFilter === 'all' && (
            <div className="mt-4">
              <Button variant="primary" onClick={onOpenNewInvoice}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Buat Nota Pertama</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {paginated.map((inv) => {
              const cust = customerMap.get(inv.customer_id);
              const summary = itemSummaryMap.get(inv.id) ?? '-';
              const remaining = Math.max(0, inv.total_amount - inv.paid_amount);

              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onSelectInvoice(inv.id)}
                  className="w-full text-left pagaro-card pagaro-card-interactive p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-xs font-semibold text-red-700 dark:text-red-400">
                          {inv.invoice_number}
                        </span>
                        <Badge tone={paymentTone(inv.payment_status)}>
                          {PAYMENT_STATUS_LABELS[inv.payment_status]}
                        </Badge>
                        <Badge tone="neutral">
                          {PRODUCTION_STATUS_LABELS[inv.production_status]}
                        </Badge>
                        {inv.sync_status !== 'synced' && (
                          <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                            (Menunggu sync)
                          </span>
                        )}
                      </div>

                      <p className="font-bold text-base truncate">{cust?.name ?? 'Pelanggan'}</p>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">
                        {summary}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        Order: {formatDateId(inv.order_date)}
                        {inv.due_date ? ` | Selesai: ${formatDateId(inv.due_date)}` : ''}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-default)] shrink-0 tabular-nums">
                      <p className="text-base sm:text-lg font-extrabold">
                        {formatRupiah(inv.total_amount)}
                      </p>
                      {remaining > 0 ? (
                        <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                          Sisa {formatRupiah(remaining)}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Lunas
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {filtered.length > PAGE_SIZE && (
            <nav
              aria-label="Navigasi halaman nota"
              className="pagaro-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] tabular-nums">
                Menampilkan <strong className="text-[var(--text-primary)]">{startIndex + 1}</strong>
                {' - '}
                <strong className="text-[var(--text-primary)]">
                  {Math.min(startIndex + PAGE_SIZE, filtered.length)}
                </strong>{' '}
                dari <strong className="text-[var(--text-primary)]">{filtered.length}</strong> nota
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </Button>

                <span className="text-xs sm:text-sm font-semibold tabular-nums px-1.5">
                  {safePage} / {totalPages}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  aria-label="Halaman berikutnya"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
