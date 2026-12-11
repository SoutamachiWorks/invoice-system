import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Search, Pencil, Phone, MapPin, ReceiptText, Trash2 } from 'lucide-react';
import { db, saveCustomer, softDeleteCustomer } from '../../lib/db';
import type { Customer } from '../../types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { normalizeWhatsappPhone } from '../../utils/format';

interface CustomersPageProps {
  onCreateInvoiceForCustomer: (customerId: string) => void;
}

export function CustomersPage({ onCreateInvoiceForCustomer }: CustomersPageProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customers = useLiveQuery(
    () =>
      db.customers
        .filter((c) => !c.deleted_at)
        .sortBy('name'),
    []
  );

  const invoices = useLiveQuery(
    () => db.invoices.filter((inv) => !inv.deleted_at).toArray(),
    []
  );

  const invoiceCountByCustomer = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices ?? []) {
      map.set(inv.customer_id, (map.get(inv.customer_id) ?? 0) + 1);
    }
    return map;
  }, [invoices]);

  const filtered = useMemo(() => {
    const list = customers ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setAddress('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setName(customer.name);
    setPhone(customer.phone);
    setAddress(customer.address);
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama pelanggan wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveCustomer({
        id: editing?.id,
        name,
        phone,
        address,
      });
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pelanggan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer: Customer) => {
    const count = invoiceCountByCustomer.get(customer.id) ?? 0;
    if (count > 0) {
      window.alert(
        `Pelanggan "${customer.name}" masih memiliki ${count} nota aktif dan tidak dapat dihapus.`
      );
      return;
    }
    if (!window.confirm(`Hapus pelanggan "${customer.name}"?`)) return;
    await softDeleteCustomer(customer.id);
  };

  const isLoading = customers === undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Pelanggan</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Daftar pelanggan, tim, dan instansi pemesan konveksi.
          </p>
        </div>
        <Button variant="primary" onClick={openAdd}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Pelanggan</span>
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search
          className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Cari nama atau nomor WhatsApp pelanggan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau nomor WA..."
          className="w-full min-h-11 pl-10 pr-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-sm"
        />
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-secondary)]">
          Memuat daftar pelanggan dari penyimpanan lokal...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-semibold text-base">
            {search.trim() ? 'Pelanggan tidak ditemukan' : 'Belum ada data pelanggan'}
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {search.trim()
              ? `Tidak ada pelanggan yang cocok dengan kata kunci "${search.trim()}".`
              : 'Tambahkan pelanggan pertama agar bisa langsung membuat nota order.'}
          </p>
          {!search.trim() && (
            <div className="mt-4">
              <Button variant="primary" onClick={openAdd}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Pelanggan Pertama</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((customer) => {
            const count = invoiceCountByCustomer.get(customer.id) ?? 0;
            const waNumber = normalizeWhatsappPhone(customer.phone);
            return (
              <div
                key={customer.id}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold text-base truncate">{customer.name}</h2>
                    <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums shrink-0">
                      {count} nota
                    </span>
                  </div>

                  {customer.phone && (
                    <p className="text-sm text-[var(--text-secondary)] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {waNumber ? (
                        <a
                          href={`https://wa.me/${waNumber}`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline text-[var(--text-primary)] tabular-nums"
                        >
                          {customer.phone}
                        </a>
                      ) : (
                        <span className="tabular-nums">{customer.phone}</span>
                      )}
                    </p>
                  )}

                  {customer.address && (
                    <p className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{customer.address}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-default)]">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onCreateInvoiceForCustomer(customer.id)}
                  >
                    <ReceiptText className="w-4 h-4" aria-hidden="true" />
                    <span>Buat Nota</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(customer)}
                    aria-label={`Ubah data ${customer.name}`}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(customer)}
                    aria-label={`Hapus ${customer.name}`}
                    className="text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 ml-auto"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}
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

          <div>
            <label htmlFor="cust-name" className="block text-sm font-medium mb-1">
              Nama Pelanggan / Instansi / Tim
            </label>
            <input
              id="cust-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama pemesan atau komunitas"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div>
            <label htmlFor="cust-phone" className="block text-sm font-medium mb-1">
              Nomor WhatsApp
            </label>
            <input
              id="cust-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full min-h-11 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="cust-address" className="block text-sm font-medium mb-1">
              Alamat (Opsional)
            </label>
            <textarea
              id="cust-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Alamat pengiriman atau catatan lokasi"
              className="w-full px-3 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-page)] text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Pelanggan'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
