import { db } from './db';
import { supabase } from './supabase';
import type { Customer, Invoice, InvoiceItem, Payment } from '../types';

export interface SyncResult {
  ok: boolean;
  pushed: number;
  pulled: number;
  error?: string;
  syncedAt?: string;
}

const LAST_SYNC_KEY = 'last_synced_at';
let activeSyncPromise: Promise<SyncResult> | null = null;

function stripSyncStatus<T extends { sync_status: string }>(record: T): Omit<T, 'sync_status'> {
  const { sync_status: _ignored, ...rest } = record;
  return rest;
}

export async function pushPendingChanges(): Promise<{ pushed: number; error?: string }> {
  if (!supabase) {
    return { pushed: 0, error: 'Supabase belum dikonfigurasi.' };
  }
  if (!navigator.onLine) {
    return { pushed: 0, error: 'Perangkat sedang offline.' };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { pushed: 0, error: 'Sesi login cloud belum aktif.' };
  }

  let pushed = 0;

  // Urutan push mengikuti relasi foreign key: customers -> invoices -> invoice_items -> payments
  const pendingCustomers = await db.customers
    .where('sync_status')
    .anyOf('pending', 'failed')
    .toArray();
  if (pendingCustomers.length > 0) {
    const { error } = await supabase
      .from('customers')
      .upsert(pendingCustomers.map(stripSyncStatus), { onConflict: 'id' });
    if (error) return { pushed, error: `Gagal sync pelanggan: ${error.message}` };
    await db.customers.bulkPut(
      pendingCustomers.map((row) => ({ ...row, sync_status: 'synced' as const }))
    );
    pushed += pendingCustomers.length;
  }

  const pendingInvoices = await db.invoices
    .where('sync_status')
    .anyOf('pending', 'failed')
    .toArray();
  if (pendingInvoices.length > 0) {
    const { error } = await supabase
      .from('invoices')
      .upsert(pendingInvoices.map(stripSyncStatus), { onConflict: 'id' });
    if (error) return { pushed, error: `Gagal sync nota: ${error.message}` };
    await db.invoices.bulkPut(
      pendingInvoices.map((row) => ({ ...row, sync_status: 'synced' as const }))
    );
    pushed += pendingInvoices.length;
  }

  const pendingItems = await db.invoice_items
    .where('sync_status')
    .anyOf('pending', 'failed')
    .toArray();
  if (pendingItems.length > 0) {
    const { error } = await supabase
      .from('invoice_items')
      .upsert(pendingItems.map(stripSyncStatus), { onConflict: 'id' });
    if (error) return { pushed, error: `Gagal sync item nota: ${error.message}` };
    await db.invoice_items.bulkPut(
      pendingItems.map((row) => ({ ...row, sync_status: 'synced' as const }))
    );
    pushed += pendingItems.length;
  }

  const pendingPayments = await db.payments
    .where('sync_status')
    .anyOf('pending', 'failed')
    .toArray();
  if (pendingPayments.length > 0) {
    const { error } = await supabase
      .from('payments')
      .upsert(pendingPayments.map(stripSyncStatus), { onConflict: 'id' });
    if (error) return { pushed, error: `Gagal sync pembayaran: ${error.message}` };
    await db.payments.bulkPut(
      pendingPayments.map((row) => ({ ...row, sync_status: 'synced' as const }))
    );
    pushed += pendingPayments.length;
  }

  return { pushed };
}

export async function pullLatestChanges(): Promise<{ pulled: number; syncedAt?: string; error?: string }> {
  if (!supabase) {
    return { pulled: 0, error: 'Supabase belum dikonfigurasi.' };
  }
  if (!navigator.onLine) {
    return { pulled: 0, error: 'Perangkat sedang offline.' };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    return { pulled: 0, error: 'Sesi login cloud belum aktif.' };
  }

  const meta = await db.sync_meta.get(LAST_SYNC_KEY);
  const lastSyncedAt = meta?.value;
  // Buffer 2 menit agar perbedaan jam antar perangkat (HP/PC/server) tidak melewatkan data baru
  const sinceIso = lastSyncedAt
    ? new Date(new Date(lastSyncedAt).getTime() - 2 * 60 * 1000).toISOString()
    : null;
  const nowIso = new Date().toISOString();
  let pulled = 0;

  const pullTable = async <T extends { id: string; updated_at: string }>(
    tableName: 'customers' | 'invoices' | 'invoice_items' | 'payments'
  ): Promise<{ rows: T[]; error?: string }> => {
    let query = supabase!.from(tableName).select('*');
    if (sinceIso) {
      query = query.gt('updated_at', sinceIso);
    }
    const { data, error } = await query;
    if (error) return { rows: [], error: `Gagal tarik ${tableName}: ${error.message}` };
    return { rows: (data ?? []) as T[] };
  };

  const [cRes, iRes, itRes, pRes] = await Promise.all([
    pullTable<Omit<Customer, 'sync_status'>>('customers'),
    pullTable<Omit<Invoice, 'sync_status'>>('invoices'),
    pullTable<Omit<InvoiceItem, 'sync_status'>>('invoice_items'),
    pullTable<Omit<Payment, 'sync_status'>>('payments'),
  ]);

  const firstError = cRes.error || iRes.error || itRes.error || pRes.error;
  if (firstError) return { pulled: 0, error: firstError };

  await db.transaction(
    'rw',
    [db.customers, db.invoices, db.invoice_items, db.payments, db.sync_meta],
    async () => {
      for (const remote of cRes.rows) {
        const local = await db.customers.get(remote.id);
        if (!local || local.sync_status === 'synced' || remote.updated_at >= local.updated_at) {
          await db.customers.put({ ...remote, sync_status: 'synced' });
          pulled += 1;
        }
      }

      for (const remote of iRes.rows) {
        const local = await db.invoices.get(remote.id);
        if (!local || local.sync_status === 'synced' || remote.updated_at >= local.updated_at) {
          await db.invoices.put({
            ...remote,
            subtotal: Number(remote.subtotal),
            discount: Number(remote.discount),
            total_amount: Number(remote.total_amount),
            paid_amount: Number(remote.paid_amount),
            sync_status: 'synced',
          });
          pulled += 1;
        }
      }

      for (const remote of itRes.rows) {
        const local = await db.invoice_items.get(remote.id);
        if (!local || local.sync_status === 'synced' || remote.updated_at >= local.updated_at) {
          await db.invoice_items.put({
            ...remote,
            qty: Number(remote.qty),
            unit_price: Number(remote.unit_price),
            subtotal: Number(remote.subtotal),
            size_breakdown: remote.size_breakdown ?? {},
            sync_status: 'synced',
          });
          pulled += 1;
        }
      }

      for (const remote of pRes.rows) {
        const local = await db.payments.get(remote.id);
        if (!local || local.sync_status === 'synced' || remote.updated_at >= local.updated_at) {
          await db.payments.put({
            ...remote,
            amount: Number(remote.amount),
            sync_status: 'synced',
          });
          pulled += 1;
        }
      }

      await db.sync_meta.put({ key: LAST_SYNC_KEY, value: nowIso });
    }
  );

  return { pulled, syncedAt: nowIso };
}

export async function syncAll(): Promise<SyncResult> {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    try {
      const pushRes = await pushPendingChanges();
      if (pushRes.error) {
        return { ok: false, pushed: pushRes.pushed, pulled: 0, error: pushRes.error };
      }

      const pullRes = await pullLatestChanges();
      if (pullRes.error) {
        return {
          ok: false,
          pushed: pushRes.pushed,
          pulled: pullRes.pulled,
          error: pullRes.error,
        };
      }

      return {
        ok: true,
        pushed: pushRes.pushed,
        pulled: pullRes.pulled,
        syncedAt: pullRes.syncedAt,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sinkronisasi gagal.';
      return { ok: false, pushed: 0, pulled: 0, error: message };
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

export async function getLastSyncedAt(): Promise<string | null> {
  const row = await db.sync_meta.get(LAST_SYNC_KEY);
  return row?.value ?? null;
}
