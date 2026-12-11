import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Pencil, Trash2, Wallet, Printer, ClipboardList } from 'lucide-react';
import {
  db,
  softDeleteInvoice,
  softDeletePayment,
  updateInvoiceProductionStatus,
} from '../../lib/db';
import type { Invoice, ProductionStatus, StoreProfile } from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { PaymentModal } from '../payments/PaymentModal';
import { InvoicePreview } from './InvoicePreview';
import {
  formatDateId,
  formatRupiah,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  PRODUCTION_STATUS_ORDER,
} from '../../utils/format';

interface InvoiceDetailModalProps {
  invoiceId: string | null;
  storeProfile: StoreProfile;
  onClose: () => void;
  onEdit: (invoice: Invoice) => void;
}

export function InvoiceDetailModal({
  invoiceId,
  storeProfile,
  onClose,
  onEdit,
}: InvoiceDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'manage' | 'preview'>('manage');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const invoice = useLiveQuery(
    () => (invoiceId ? db.invoices.get(invoiceId) : undefined),
    [invoiceId]
  );

  const customer = useLiveQuery(
    () => (invoice ? db.customers.get(invoice.customer_id) : undefined),
    [invoice?.customer_id]
  );

  const items = useLiveQuery(
    () =>
      invoiceId
        ? db.invoice_items
            .where('invoice_id')
            .equals(invoiceId)
            .filter((it) => !it.deleted_at)
            .toArray()
        : [],
    [invoiceId]
  );

  const payments = useLiveQuery(
    () =>
      invoiceId
        ? db.payments
            .where('invoice_id')
            .equals(invoiceId)
            .filter((p) => !p.deleted_at)
            .sortBy('payment_date')
        : [],
    [invoiceId]
  );

  if (!invoiceId || !invoice) return null;

  const remaining = Math.max(0, invoice.total_amount - invoice.paid_amount);

  const paymentTone =
    invoice.payment_status === 'paid'
      ? 'emerald'
      : invoice.payment_status === 'dp'
      ? 'amber'
      : 'red';

  const handleStatusChange = async (next: ProductionStatus) => {
    await updateInvoiceProductionStatus(invoice.id, next);
  };

  const handleDeleteInvoice = async () => {
    if (!window.confirm(`Hapus nota ${invoice.invoice_number}? Semua item & riwayat bayar nota ini ikut dihapus.`)) {
      return;
    }
    await softDeleteInvoice(invoice.id);
    onClose();
  };

  const handleDeletePayment = async (paymentId: string, amount: number) => {
    if (!window.confirm(`Hapus catatan pembayaran sebesar ${formatRupiah(amount)}?`)) return;
    await softDeletePayment(paymentId);
  };

  return (
    <>
      <Modal
        open={Boolean(invoiceId)}
        onClose={onClose}
        title={invoice.invoice_number}
        subtitle={`${customer?.name ?? 'Pelanggan'} | Order ${formatDateId(invoice.order_date)}`}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-5">
          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Tampilan detail nota"
            className="no-print flex items-center gap-2 border-b border-[var(--border-default)] pb-3"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'manage'}
              onClick={() => setActiveTab('manage')}
              className={`min-h-11 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                activeTab === 'manage'
                  ? 'bg-red-700 text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Produksi & Pembayaran</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preview'}
              onClick={() => setActiveTab('preview')}
              className={`min-h-11 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                activeTab === 'preview'
                  ? 'bg-red-700 text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Kirim WA / Cetak Nota</span>
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onEdit(invoice)}
                aria-label="Edit nota"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeleteInvoice}
                aria-label="Hapus nota"
                className="text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          {activeTab === 'manage' ? (
            <div className="space-y-5">
              {/* Payment Overview */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5 tabular-nums">
                  <p className="text-xs text-[var(--text-secondary)]">Total Tagihan</p>
                  <p className="text-lg font-extrabold mt-0.5">
                    {formatRupiah(invoice.total_amount)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5 tabular-nums">
                  <p className="text-xs text-[var(--text-secondary)]">Sudah Dibayar</p>
                  <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {formatRupiah(invoice.paid_amount)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-[var(--text-secondary)]">Sisa Tagihan</p>
                    <Badge tone={paymentTone}>
                      {PAYMENT_STATUS_LABELS[invoice.payment_status]}
                    </Badge>
                  </div>
                  <p
                    className={`text-lg font-extrabold mt-0.5 ${
                      remaining > 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {formatRupiah(remaining)}
                  </p>
                </div>
              </div>

              {/* Production Status Stepper */}
              <div className="space-y-2">
                <p className="text-sm font-bold">Progres Produksi</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PRODUCTION_STATUS_ORDER.map((status) => {
                    const active = invoice.production_status === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleStatusChange(status)}
                        aria-pressed={active}
                        className={`min-h-11 px-3 rounded-lg border text-xs sm:text-sm font-semibold transition-colors ${
                          active
                            ? 'pagaro-brand-gradient text-white border-red-900'
                            : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {PRODUCTION_STATUS_LABELS[status]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payments History */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">Riwayat Pembayaran</p>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setPaymentModalOpen(true)}
                  >
                    <Wallet className="w-4 h-4" aria-hidden="true" />
                    <span>Catat Pembayaran</span>
                  </Button>
                </div>

                {(payments ?? []).length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-default)] p-5 text-center text-sm text-[var(--text-secondary)]">
                    Belum ada pembayaran tercatat untuk nota ini. Klik &quot;Catat Pembayaran&quot; untuk input DP atau pelunasan.
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border-default)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-page)]">
                    {(payments ?? []).map((payment) => (
                      <div
                        key={payment.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm tabular-nums">
                              {formatRupiah(payment.amount)}
                            </span>
                            <Badge tone="neutral">
                              {PAYMENT_TYPE_LABELS[payment.payment_type]}
                            </Badge>
                            <Badge tone="neutral">
                              {PAYMENT_METHOD_LABELS[payment.payment_method]}
                            </Badge>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                            {formatDateId(payment.payment_date)}
                            {payment.notes ? ` | ${payment.notes}` : ''}
                          </p>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeletePayment(payment.id, payment.amount)}
                          aria-label="Hapus pembayaran"
                          className="text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <InvoicePreview
              invoice={invoice}
              customer={customer}
              items={items ?? []}
              payments={payments ?? []}
              storeProfile={storeProfile}
            />
          )}
        </div>
      </Modal>

      <PaymentModal
        open={paymentModalOpen}
        invoice={invoice}
        onClose={() => setPaymentModalOpen(false)}
      />
    </>
  );
}
