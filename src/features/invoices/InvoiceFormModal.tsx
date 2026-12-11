import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Trash2, Check, X } from 'lucide-react';
import {
  db,
  saveCustomer,
  saveInvoiceWithItems,
  type InvoiceItemDraft,
} from '../../lib/db';
import type {
  Invoice,
  ItemCategory,
  PaymentMethod,
  SizeBreakdown,
} from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import {
  addDaysIsoDate,
  CATEGORY_LABELS,
  DEFAULT_SIZES,
  formatRupiah,
  parseIntegerInput,
  PAYMENT_METHOD_LABELS,
  sumSizeBreakdown,
  todayIsoDate,
} from '../../utils/format';

interface InvoiceFormModalProps {
  open: boolean;
  editingInvoice?: Invoice | null;
  preselectedCustomerId?: string | null;
  onClose: () => void;
  onSaved: (invoiceId: string) => void;
}

interface EditableItem extends InvoiceItemDraft {
  localKey: string;
  customSizeInput: string;
  customSizes: string[];
}

function createEmptyItem(): EditableItem {
  return {
    localKey: crypto.randomUUID(),
    category: 'sablon',
    item_name: '',
    material: '',
    size_breakdown: {},
    qty: 1,
    unit_price: 0,
    notes: '',
    customSizeInput: '',
    customSizes: [],
  };
}

export function InvoiceFormModal({
  open,
  editingInvoice,
  preselectedCustomerId,
  onClose,
  onSaved,
}: InvoiceFormModalProps) {
  const customers = useLiveQuery(
    () => db.customers.filter((c) => !c.deleted_at).sortBy('name'),
    []
  );

  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [orderDate, setOrderDate] = useState(todayIsoDate());
  const [dueDate, setDueDate] = useState(addDaysIsoDate(todayIsoDate(), 7));
  const [discountStr, setDiscountStr] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<EditableItem[]>([createEmptyItem()]);

  // DP awal saat buat nota baru
  const [withInitialDp, setWithInitialDp] = useState(false);
  const [dpAmountStr, setDpAmountStr] = useState('');
  const [dpMethod, setDpMethod] = useState<PaymentMethod>('transfer');
  const [dpNotes, setDpNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowSuggestions(false);

    if (editingInvoice) {
      setCustomerId(editingInvoice.customer_id);
      void db.customers.get(editingInvoice.customer_id).then((cust) => {
        setCustomerName(cust?.name ?? '');
        setCustomerPhone(cust?.phone ?? '');
      });
      setOrderDate(editingInvoice.order_date);
      setDueDate(editingInvoice.due_date || '');
      setDiscountStr(String(editingInvoice.discount));
      setNotes(editingInvoice.notes);
      setWithInitialDp(false);
      setDpAmountStr('');

      void db.invoice_items
        .where('invoice_id')
        .equals(editingInvoice.id)
        .filter((it) => !it.deleted_at)
        .toArray()
        .then((loaded) => {
          if (loaded.length > 0) {
            setItems(
              loaded.map((it) => ({
                localKey: it.id,
                id: it.id,
                category: it.category,
                item_name: it.item_name,
                material: it.material,
                size_breakdown: { ...it.size_breakdown },
                qty: it.qty,
                unit_price: it.unit_price,
                design_image_url: it.design_image_url,
                notes: it.notes,
                customSizeInput: '',
                customSizes: Object.keys(it.size_breakdown).filter(
                  (k) => !(DEFAULT_SIZES as readonly string[]).includes(k)
                ),
              }))
            );
          } else {
            setItems([createEmptyItem()]);
          }
        });
    } else {
      const today = todayIsoDate();
      setCustomerId(preselectedCustomerId ?? '');
      if (preselectedCustomerId) {
        void db.customers.get(preselectedCustomerId).then((cust) => {
          setCustomerName(cust?.name ?? '');
          setCustomerPhone(cust?.phone ?? '');
        });
      } else {
        setCustomerName('');
        setCustomerPhone('');
      }
      setOrderDate(today);
      setDueDate(addDaysIsoDate(today, 7));
      setDiscountStr('0');
      setNotes('');
      setItems([createEmptyItem()]);
      setWithInitialDp(false);
      setDpAmountStr('');
      setDpMethod('transfer');
      setDpNotes('');
    }
  }, [open, editingInvoice, preselectedCustomerId]);

  const matchingCustomers = useMemo(() => {
    const list = customers ?? [];
    const q = customerName.trim().toLowerCase();
    if (!q) return list.slice(0, 6);
    return list
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q))
      .slice(0, 6);
  }, [customers, customerName]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.qty * item.unit_price, 0),
    [items]
  );
  const discount = Math.min(subtotal, parseIntegerInput(discountStr));
  const totalAmount = Math.max(0, subtotal - discount);
  const dpAmount = parseIntegerInput(dpAmountStr);

  const updateItem = (localKey: string, updater: (prev: EditableItem) => EditableItem) => {
    setItems((prev) => prev.map((it) => (it.localKey === localKey ? updater(it) : it)));
  };

  const handleSizeChange = (localKey: string, sizeKey: string, rawVal: string) => {
    const qtyVal = parseIntegerInput(rawVal);
    updateItem(localKey, (item) => {
      const nextSizes: SizeBreakdown = { ...item.size_breakdown };
      if (qtyVal > 0) {
        nextSizes[sizeKey] = qtyVal;
      } else {
        delete nextSizes[sizeKey];
      }
      const totalFromSizes = sumSizeBreakdown(nextSizes);
      return {
        ...item,
        size_breakdown: nextSizes,
        qty: totalFromSizes > 0 ? totalFromSizes : item.qty,
      };
    });
  };

  const handleAddCustomSize = (localKey: string) => {
    updateItem(localKey, (item) => {
      const cleanSize = item.customSizeInput.trim().toUpperCase();
      if (!cleanSize) return item;
      const isDefault = (DEFAULT_SIZES as readonly string[]).includes(cleanSize);
      const nextCustomSizes =
        isDefault || item.customSizes.includes(cleanSize)
          ? item.customSizes
          : [...item.customSizes, cleanSize];
      return {
        ...item,
        customSizes: nextCustomSizes,
        customSizeInput: '',
      };
    });
  };

  const handleRemoveCustomSize = (localKey: string, sizeKey: string) => {
    updateItem(localKey, (item) => {
      const nextSizes: SizeBreakdown = { ...item.size_breakdown };
      delete nextSizes[sizeKey];
      const totalFromSizes = sumSizeBreakdown(nextSizes);
      return {
        ...item,
        customSizes: item.customSizes.filter((s) => s !== sizeKey),
        size_breakdown: nextSizes,
        qty: totalFromSizes > 0 ? totalFromSizes : item.qty,
      };
    });
  };

  const handleSelectSuggestion = (id: string, name: string, phone: string) => {
    setCustomerId(id);
    setCustomerName(name);
    setCustomerPhone(phone);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    if (!trimmedName) {
      setError('Nama pelanggan wajib diisi.');
      return;
    }

    const validItems = items.filter((it) => it.item_name.trim().length > 0);
    if (validItems.length === 0) {
      setError('Minimal 1 item pesanan harus memiliki nama.');
      return;
    }

    for (const item of validItems) {
      if (item.qty <= 0) {
        setError(`Jumlah (qty) pada "${item.item_name}" harus minimal 1.`);
        return;
      }
    }

    if (!editingInvoice && withInitialDp && dpAmount > totalAmount) {
      const ok = window.confirm(
        `Nominal DP (${formatRupiah(dpAmount)}) lebih besar dari total tagihan (${formatRupiah(totalAmount)}). Tetap lanjutkan?`
      );
      if (!ok) return;
    }

    setSaving(true);
    try {
      let resolvedCustomerId = customerId;

      if (resolvedCustomerId) {
        const existing = await db.customers.get(resolvedCustomerId);
        if (existing && trimmedPhone && trimmedPhone !== existing.phone) {
          await saveCustomer({
            id: existing.id,
            name: existing.name,
            phone: trimmedPhone,
            address: existing.address,
          });
        }
      } else {
        const exactMatch = (customers ?? []).find(
          (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
        );
        if (exactMatch) {
          resolvedCustomerId = exactMatch.id;
          if (trimmedPhone && trimmedPhone !== exactMatch.phone) {
            await saveCustomer({
              id: exactMatch.id,
              name: exactMatch.name,
              phone: trimmedPhone,
              address: exactMatch.address,
            });
          }
        } else {
          const created = await saveCustomer({
            name: trimmedName,
            phone: trimmedPhone,
            address: '',
          });
          resolvedCustomerId = created.id;
        }
      }

      const saved = await saveInvoiceWithItems({
        id: editingInvoice?.id,
        customer_id: resolvedCustomerId,
        order_date: orderDate,
        due_date: dueDate,
        discount,
        notes,
        items: validItems.map((it) => ({
          id: it.id,
          category: it.category,
          item_name: it.item_name,
          material: it.material,
          size_breakdown: it.size_breakdown,
          qty: it.qty,
          unit_price: it.unit_price,
          design_image_url: it.design_image_url ?? null,
          notes: it.notes,
        })),
        initialPayment:
          !editingInvoice && withInitialDp && dpAmount > 0
            ? {
                amount: dpAmount,
                payment_date: orderDate,
                payment_method: dpMethod,
                payment_type: dpAmount >= totalAmount && totalAmount > 0 ? 'pelunasan' : 'dp',
                notes: dpNotes,
              }
            : undefined,
      });
      onSaved(saved.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan nota.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingInvoice ? `Edit Nota ${editingInvoice.invoice_number}` : 'Buat Nota Baru'}
      subtitle="Data tersimpan langsung di perangkat dan otomatis sinkron saat online."
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs sm:text-sm text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        {/* Customer & Dates */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="inv-customer-name" className="text-sm font-semibold">
                  Nama Pelanggan
                </label>
                {customerId && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Pelanggan terdaftar
                  </span>
                )}
              </div>
              <input
                id="inv-customer-name"
                type="text"
                required
                autoComplete="off"
                value={customerName}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => {
                  window.setTimeout(() => setShowSuggestions(false), 150);
                }}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setCustomerId('');
                  setShowSuggestions(true);
                }}
                placeholder="Ketik nama pelanggan / tim..."
                className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
              />

              {showSuggestions && matchingCustomers.length > 0 && (
                <div
                  role="listbox"
                  aria-label="Saran pelanggan yang pernah order"
                  className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-lg divide-y divide-[var(--border-default)]"
                >
                  {matchingCustomers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="option"
                      aria-selected={customerId === c.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectSuggestion(c.id, c.name, c.phone)}
                      className="w-full min-h-11 px-3 py-2 text-left hover:bg-[var(--bg-subtle)] flex items-center justify-between gap-2"
                    >
                      <span className="text-sm font-medium truncate">{c.name}</span>
                      {c.phone && (
                        <span className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
                          {c.phone}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Ketik langsung untuk pelanggan baru, atau pilih dari saran jika pernah order.
              </p>
            </div>

            <div>
              <label htmlFor="inv-customer-phone" className="block text-sm font-medium mb-1">
                No. WhatsApp (Opsional)
              </label>
              <input
                id="inv-customer-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="inv-order-date" className="block text-sm font-medium mb-1">
                Tanggal Order
              </label>
              <input
                id="inv-order-date"
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="inv-due-date" className="block text-sm font-medium mb-1">
                Estimasi Selesai
              </label>
              <input
                id="inv-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Items List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Item Pesanan Konveksi</h3>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setItems((prev) => [...prev, createEmptyItem()])}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Item</span>
            </Button>
          </div>

          {items.map((item, idx) => {
            const sizeKeys = Array.from(
              new Set([...DEFAULT_SIZES, ...item.customSizes, ...Object.keys(item.size_breakdown)])
            );
            const sizeSum = sumSizeBreakdown(item.size_breakdown);

            return (
              <div
                key={item.localKey}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-[var(--text-secondary)]">
                    Item #{idx + 1}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((it) => it.localKey !== item.localKey))
                      }
                      aria-label={`Hapus item ${idx + 1}`}
                      className="min-h-9 px-2 inline-flex items-center gap-1 rounded-md text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor={`item-cat-${item.localKey}`}
                      className="block text-xs font-medium mb-1"
                    >
                      Kategori
                    </label>
                    <select
                      id={`item-cat-${item.localKey}`}
                      value={item.category}
                      onChange={(e) =>
                        updateItem(item.localKey, (prev) => ({
                          ...prev,
                          category: e.target.value as ItemCategory,
                        }))
                      }
                      className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
                    >
                      {(Object.keys(CATEGORY_LABELS) as ItemCategory[]).map((cat) => (
                        <option key={cat} value={cat}>
                          {CATEGORY_LABELS[cat]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`item-name-${item.localKey}`}
                      className="block text-xs font-medium mb-1"
                    >
                      Nama Pesanan
                    </label>
                    <input
                      id={`item-name-${item.localKey}`}
                      type="text"
                      required
                      value={item.item_name}
                      onChange={(e) =>
                        updateItem(item.localKey, (prev) => ({
                          ...prev,
                          item_name: e.target.value,
                        }))
                      }
                      placeholder={
                        item.category === 'sablon'
                          ? 'Contoh: Jasa Sablon Plastisol / DTF (bahan dari pelanggan)'
                          : item.category === 'sablon_kaos'
                          ? 'Contoh: Kaos Event + Sablon DTF'
                          : item.category === 'jersey'
                          ? 'Contoh: Jersey Futsal Full Print'
                          : item.category === 'bordir'
                          ? 'Contoh: Polo Shirt Bordir Logo Dada'
                          : 'Nama pesanan konveksi'
                      }
                      className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`item-mat-${item.localKey}`}
                    className="block text-xs font-medium mb-1"
                  >
                    {item.category === 'sablon'
                      ? 'Jenis Sablon (Opsional)'
                      : 'Jenis Bahan / Sablon (Opsional)'}
                  </label>
                  <input
                    id={`item-mat-${item.localKey}`}
                    type="text"
                    value={item.material}
                    onChange={(e) =>
                      updateItem(item.localKey, (prev) => ({
                        ...prev,
                        material: e.target.value,
                      }))
                    }
                    placeholder={
                      item.category === 'sablon'
                        ? 'Contoh: Plastisol, DTF, Rubber, Polyflex'
                        : item.category === 'sablon_kaos'
                        ? 'Contoh: Cotton Combed 30s + Sablon DTF'
                        : 'Contoh: Dryfit Milano, Cotton Combed 30s, Lacoste CVC'
                    }
                    className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
                  />
                </div>

                {/* Size Breakdown */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">
                      Rincian Ukuran (otomatis hitung total pcs)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label={`Tambah ukuran khusus item ${idx + 1}`}
                        value={item.customSizeInput}
                        onChange={(e) =>
                          updateItem(item.localKey, (prev) => ({
                            ...prev,
                            customSizeInput: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomSize(item.localKey);
                          }
                        }}
                        placeholder="Ukuran lain (3XL)"
                        className="w-28 min-h-9 px-2.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        className="min-h-9 px-2.5 text-xs"
                        onClick={() => handleAddCustomSize(item.localKey)}
                      >
                        + Ukuran
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {sizeKeys.map((sz) => {
                      const isCustom = !(DEFAULT_SIZES as readonly string[]).includes(sz);
                      return (
                        <div key={sz} className="flex flex-col">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <label
                              htmlFor={`sz-${item.localKey}-${sz}`}
                              className="text-[11px] font-mono-code font-semibold text-[var(--text-secondary)] truncate"
                            >
                              {sz}
                            </label>
                            {isCustom && (
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomSize(item.localKey, sz)}
                                aria-label={`Hapus ukuran ${sz}`}
                                title={`Hapus ukuran ${sz}`}
                                className="inline-flex items-center justify-center rounded text-[var(--text-secondary)] hover:text-red-700 dark:hover:text-red-400"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <input
                            id={`sz-${item.localKey}-${sz}`}
                            type="number"
                            min={0}
                            inputMode="numeric"
                            value={item.size_breakdown[sz] ?? ''}
                            onChange={(e) => handleSizeChange(item.localKey, sz, e.target.value)}
                            placeholder="0"
                            className="w-full min-h-10 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm font-semibold tabular-nums"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Qty, Price, Subtotal */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                  <div>
                    <label
                      htmlFor={`item-qty-${item.localKey}`}
                      className="block text-xs font-medium mb-1"
                    >
                      Total Qty (pcs)
                    </label>
                    <input
                      id={`item-qty-${item.localKey}`}
                      type="number"
                      min={1}
                      required
                      readOnly={sizeSum > 0}
                      value={item.qty}
                      onChange={(e) =>
                        updateItem(item.localKey, (prev) => ({
                          ...prev,
                          qty: Math.max(1, parseIntegerInput(e.target.value)),
                        }))
                      }
                      className={`w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] text-sm font-bold tabular-nums ${
                        sizeSum > 0
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-[var(--text-secondary)]'
                          : 'bg-[var(--bg-surface)]'
                      }`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`item-price-${item.localKey}`}
                      className="block text-xs font-medium mb-1"
                    >
                      Harga / pcs (Rp)
                    </label>
                    <input
                      id={`item-price-${item.localKey}`}
                      type="text"
                      inputMode="numeric"
                      value={
                        item.unit_price > 0
                          ? new Intl.NumberFormat('id-ID').format(item.unit_price)
                          : ''
                      }
                      onChange={(e) =>
                        updateItem(item.localKey, (prev) => ({
                          ...prev,
                          unit_price: parseIntegerInput(e.target.value),
                        }))
                      }
                      placeholder="0"
                      className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm font-semibold tabular-nums"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex flex-col justify-end">
                    <span className="text-xs text-[var(--text-secondary)] mb-1">Subtotal Item</span>
                    <div className="min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center justify-end font-bold text-sm tabular-nums">
                      {formatRupiah(item.qty * item.unit_price)}
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`item-notes-${item.localKey}`}
                    className="block text-xs font-medium mb-1"
                  >
                    Catatan Item (Warna kain, posisi sablon/bordir, dll.)
                  </label>
                  <input
                    id={`item-notes-${item.localKey}`}
                    type="text"
                    value={item.notes}
                    onChange={(e) =>
                      updateItem(item.localKey, (prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    placeholder="Opsional"
                    className="w-full min-h-10 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-xs sm:text-sm"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Discount & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="inv-discount" className="block text-sm font-medium mb-1">
              Diskon Nota (Rp)
            </label>
            <input
              id="inv-discount"
              type="text"
              inputMode="numeric"
              value={discount > 0 ? new Intl.NumberFormat('id-ID').format(discount) : ''}
              onChange={(e) => setDiscountStr(e.target.value)}
              placeholder="0"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm font-semibold tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="inv-notes" className="block text-sm font-medium mb-1">
              Catatan Umum Nota
            </label>
            <input
              id="inv-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Ambil langsung di toko"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>
        </div>

        {/* Optional Initial DP (only on create) */}
        {!editingInvoice && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5 space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={withInitialDp}
                onChange={(e) => setWithInitialDp(e.target.checked)}
                className="w-4 h-4 accent-red-700"
              />
              <span>Sekalian catat DP / Pembayaran Awal sekarang</span>
            </label>

            {withInitialDp && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <div>
                  <label htmlFor="dp-amount" className="block text-xs font-medium mb-1">
                    Nominal DP (Rp)
                  </label>
                  <input
                    id="dp-amount"
                    type="text"
                    inputMode="numeric"
                    value={dpAmount > 0 ? new Intl.NumberFormat('id-ID').format(dpAmount) : ''}
                    onChange={(e) => setDpAmountStr(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="dp-method" className="block text-xs font-medium mb-1">
                    Metode
                  </label>
                  <select
                    id="dp-method"
                    value={dpMethod}
                    onChange={(e) => setDpMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
                  >
                    {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                      <option key={m} value={m}>
                        {PAYMENT_METHOD_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="dp-notes" className="block text-xs font-medium mb-1">
                    Catatan DP
                  </label>
                  <input
                    id="dp-notes"
                    type="text"
                    value={dpNotes}
                    onChange={(e) => setDpNotes(e.target.value)}
                    placeholder="Opsional"
                    className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Total Bar & Submit */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--border-default)]">
          <div className="tabular-nums">
            <p className="text-xs text-[var(--text-secondary)]">Total Tagihan Akhir</p>
            <p className="text-xl font-extrabold text-red-700 dark:text-red-400">
              {formatRupiah(totalAmount)}
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : editingInvoice ? 'Simpan Perubahan' : 'Simpan Nota'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
