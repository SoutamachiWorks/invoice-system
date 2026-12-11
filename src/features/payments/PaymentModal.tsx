import { useEffect, useState } from 'react';
import { addPayment } from '../../lib/db';
import type { Invoice, PaymentMethod, PaymentType } from '../../types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import {
  formatRupiah,
  parseIntegerInput,
  PAYMENT_METHOD_LABELS,
  PAYMENT_TYPE_LABELS,
  todayIsoDate,
} from '../../utils/format';

interface PaymentModalProps {
  open: boolean;
  invoice: Invoice;
  onClose: () => void;
}

export function PaymentModal({ open, invoice, onClose }: PaymentModalProps) {
  const remaining = Math.max(0, invoice.total_amount - invoice.paid_amount);

  const [paymentDate, setPaymentDate] = useState(todayIsoDate());
  const [amountStr, setAmountStr] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [paymentType, setPaymentType] = useState<PaymentType>(
    invoice.paid_amount === 0 ? 'dp' : 'pelunasan'
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPaymentDate(todayIsoDate());
      setAmountStr(remaining > 0 ? String(remaining) : '');
      setPaymentMethod('transfer');
      setPaymentType(invoice.paid_amount === 0 ? 'dp' : 'pelunasan');
      setNotes('');
      setError(null);
    }
  }, [open, remaining, invoice.paid_amount]);

  const parsedAmount = parseIntegerInput(amountStr);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (parsedAmount <= 0) {
      setError('Nominal pembayaran harus lebih dari Rp 0.');
      return;
    }

    if (parsedAmount > remaining) {
      const confirmed = window.confirm(
        `Nominal ${formatRupiah(parsedAmount)} melebihi sisa tagihan (${formatRupiah(remaining)}). Tetap simpan pembayaran ini?`
      );
      if (!confirmed) return;
    }

    setSaving(true);
    try {
      await addPayment({
        invoice_id: invoice.id,
        payment_date: paymentDate,
        amount: parsedAmount,
        payment_method: paymentMethod,
        payment_type: paymentType,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat pembayaran.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Catat Pembayaran"
      subtitle={`Nota ${invoice.invoice_number} | Sisa tagihan: ${formatRupiah(remaining)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="pay-date" className="block text-sm font-medium mb-1">
              Tanggal Bayar
            </label>
            <input
              id="pay-date"
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="pay-type" className="block text-sm font-medium mb-1">
              Jenis Pembayaran
            </label>
            <select
              id="pay-type"
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value as PaymentType)}
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            >
              {(Object.keys(PAYMENT_TYPE_LABELS) as PaymentType[]).map((key) => (
                <option key={key} value={key}>
                  {PAYMENT_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="pay-amount" className="text-sm font-medium">
              Nominal (Rp)
            </label>
            {remaining > 0 && (
              <button
                type="button"
                onClick={() => {
                  setAmountStr(String(remaining));
                  setPaymentType('pelunasan');
                }}
                className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline"
              >
                Isi Lunas ({formatRupiah(remaining)})
              </button>
            )}
          </div>
          <input
            id="pay-amount"
            type="text"
            inputMode="numeric"
            required
            value={amountStr ? new Intl.NumberFormat('id-ID').format(parsedAmount) : ''}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="0"
            className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-base font-bold tabular-nums"
          />
        </div>

        <div>
          <span className="block text-sm font-medium mb-1.5">Metode Pembayaran</span>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => {
              const selected = paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  aria-pressed={selected}
                  className={`min-h-11 rounded-lg border text-sm font-semibold transition-colors ${
                    selected
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-[var(--bg-page)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[method]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="pay-notes" className="block text-sm font-medium mb-1">
            Catatan Pembayaran (Opsional)
          </label>
          <input
            id="pay-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Transfer BCA a.n. Budi"
            className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Pembayaran'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
