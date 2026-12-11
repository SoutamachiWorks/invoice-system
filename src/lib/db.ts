import Dexie, { type Table } from 'dexie';
import type {
  Customer,
  Invoice,
  InvoiceItem,
  ItemCategory,
  Payment,
  PaymentMethod,
  PaymentType,
  ProductionStatus,
  SizeBreakdown,
  SyncMeta,
} from '../types';
import { computePaymentStatus, generateInvoiceNumber, generateUuid } from '../utils/format';

class PagaroDatabase extends Dexie {
  customers!: Table<Customer, string>;
  invoices!: Table<Invoice, string>;
  invoice_items!: Table<InvoiceItem, string>;
  payments!: Table<Payment, string>;
  sync_meta!: Table<SyncMeta, string>;

  constructor() {
    super('pagaro_invoice_db');
    this.version(1).stores({
      customers: 'id, name, phone, sync_status, updated_at, deleted_at',
      invoices:
        'id, invoice_number, customer_id, order_date, payment_status, production_status, sync_status, updated_at, deleted_at',
      invoice_items: 'id, invoice_id, category, sync_status, updated_at, deleted_at',
      payments: 'id, invoice_id, payment_date, payment_type, sync_status, updated_at, deleted_at',
      sync_meta: 'key',
    });
  }
}

export const db = new PagaroDatabase();

export interface CustomerInput {
  id?: string;
  name: string;
  phone: string;
  address: string;
}

export async function saveCustomer(input: CustomerInput): Promise<Customer> {
  const now = new Date().toISOString();
  const existing = input.id ? await db.customers.get(input.id) : undefined;
  const record: Customer = {
    id: existing?.id ?? input.id ?? generateUuid(),
    name: input.name.trim(),
    phone: input.phone.trim(),
    address: input.address.trim(),
    sync_status: 'pending',
    deleted_at: null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  await db.customers.put(record);
  return record;
}

export async function softDeleteCustomer(id: string): Promise<void> {
  const existing = await db.customers.get(id);
  if (!existing) return;
  const now = new Date().toISOString();
  await db.customers.put({
    ...existing,
    deleted_at: now,
    updated_at: now,
    sync_status: 'pending',
  });
}

export interface InvoiceItemDraft {
  id?: string;
  category: ItemCategory;
  item_name: string;
  material: string;
  size_breakdown: SizeBreakdown;
  qty: number;
  unit_price: number;
  design_image_url?: string | null;
  notes: string;
}

export interface SaveInvoicePayload {
  id?: string;
  invoice_number?: string;
  customer_id: string;
  order_date: string;
  due_date: string;
  discount: number;
  production_status?: ProductionStatus;
  notes: string;
  items: InvoiceItemDraft[];
  initialPayment?: {
    amount: number;
    payment_date: string;
    payment_method: PaymentMethod;
    payment_type: PaymentType;
    notes: string;
  };
}

export async function saveInvoiceWithItems(payload: SaveInvoicePayload): Promise<Invoice> {
  if (payload.items.length === 0) {
    throw new Error('Nota harus memiliki minimal 1 item pesanan.');
  }

  const now = new Date().toISOString();
  const invoiceId = payload.id ?? generateUuid();

  return db.transaction('rw', [db.invoices, db.invoice_items, db.payments], async () => {
    const existing = payload.id ? await db.invoices.get(payload.id) : undefined;

    const normalizedItems: InvoiceItem[] = payload.items.map((item) => {
      const qty = Math.max(1, Math.round(item.qty));
      const unitPrice = Math.max(0, Math.round(item.unit_price));
      return {
        id: item.id ?? generateUuid(),
        invoice_id: invoiceId,
        category: item.category,
        item_name: item.item_name.trim(),
        material: item.material.trim(),
        size_breakdown: item.size_breakdown,
        qty,
        unit_price: unitPrice,
        subtotal: qty * unitPrice,
        design_image_url: item.design_image_url ?? null,
        notes: item.notes.trim(),
        sync_status: 'pending',
        deleted_at: null,
        created_at: now,
        updated_at: now,
      };
    });

    const subtotal = normalizedItems.reduce((sum, item) => sum + item.subtotal, 0);
    const discount = Math.min(subtotal, Math.max(0, Math.round(payload.discount)));
    const totalAmount = Math.max(0, subtotal - discount);

    if (existing) {
      const prevItems = await db.invoice_items
        .where('invoice_id')
        .equals(invoiceId)
        .filter((i) => !i.deleted_at)
        .toArray();
      const nextIds = new Set(normalizedItems.map((i) => i.id));
      for (const prev of prevItems) {
        if (!nextIds.has(prev.id)) {
          await db.invoice_items.put({
            ...prev,
            deleted_at: now,
            updated_at: now,
            sync_status: 'pending',
          });
        }
      }
    }

    await db.invoice_items.bulkPut(normalizedItems);

    if (!existing && payload.initialPayment && payload.initialPayment.amount > 0) {
      const payAmount = Math.round(payload.initialPayment.amount);
      const initialPayRecord: Payment = {
        id: generateUuid(),
        invoice_id: invoiceId,
        payment_date: payload.initialPayment.payment_date || payload.order_date,
        amount: payAmount,
        payment_method: payload.initialPayment.payment_method,
        payment_type: payload.initialPayment.payment_type,
        proof_image_url: null,
        notes: payload.initialPayment.notes.trim(),
        sync_status: 'pending',
        deleted_at: null,
        created_at: now,
        updated_at: now,
      };
      await db.payments.put(initialPayRecord);
    }

    const activePayments = await db.payments
      .where('invoice_id')
      .equals(invoiceId)
      .filter((p) => !p.deleted_at)
      .toArray();
    const paidAmount = activePayments.reduce((sum, p) => sum + p.amount, 0);

    const invoiceRecord: Invoice = {
      id: invoiceId,
      invoice_number:
        existing?.invoice_number ??
        payload.invoice_number ??
        generateInvoiceNumber(payload.order_date),
      customer_id: payload.customer_id,
      order_date: payload.order_date,
      due_date: payload.due_date,
      subtotal,
      discount,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      payment_status: computePaymentStatus(totalAmount, paidAmount),
      production_status: payload.production_status ?? existing?.production_status ?? 'queue',
      notes: payload.notes.trim(),
      sync_status: 'pending',
      deleted_at: null,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };

    await db.invoices.put(invoiceRecord);
    return invoiceRecord;
  });
}

export async function updateInvoiceProductionStatus(
  invoiceId: string,
  production_status: ProductionStatus
): Promise<void> {
  const existing = await db.invoices.get(invoiceId);
  if (!existing) return;
  const now = new Date().toISOString();
  await db.invoices.put({
    ...existing,
    production_status,
    updated_at: now,
    sync_status: 'pending',
  });
}

export async function softDeleteInvoice(invoiceId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', [db.invoices, db.invoice_items, db.payments], async () => {
    const inv = await db.invoices.get(invoiceId);
    if (!inv) return;
    await db.invoices.put({ ...inv, deleted_at: now, updated_at: now, sync_status: 'pending' });

    const items = await db.invoice_items.where('invoice_id').equals(invoiceId).toArray();
    await db.invoice_items.bulkPut(
      items.map((item) => ({ ...item, deleted_at: now, updated_at: now, sync_status: 'pending' }))
    );

    const pays = await db.payments.where('invoice_id').equals(invoiceId).toArray();
    await db.payments.bulkPut(
      pays.map((p) => ({ ...p, deleted_at: now, updated_at: now, sync_status: 'pending' }))
    );
  });
}

export interface AddPaymentPayload {
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_type: PaymentType;
  notes: string;
}

export async function addPayment(payload: AddPaymentPayload): Promise<Payment> {
  const amount = Math.round(payload.amount);
  if (amount <= 0) {
    throw new Error('Nominal pembayaran harus lebih dari Rp 0.');
  }

  const now = new Date().toISOString();
  return db.transaction('rw', [db.invoices, db.payments], async () => {
    const invoice = await db.invoices.get(payload.invoice_id);
    if (!invoice) {
      throw new Error('Nota tidak ditemukan.');
    }

    const payment: Payment = {
      id: generateUuid(),
      invoice_id: payload.invoice_id,
      payment_date: payload.payment_date,
      amount,
      payment_method: payload.payment_method,
      payment_type: payload.payment_type,
      proof_image_url: null,
      notes: payload.notes.trim(),
      sync_status: 'pending',
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };

    await db.payments.put(payment);

    const activePayments = await db.payments
      .where('invoice_id')
      .equals(payload.invoice_id)
      .filter((p) => !p.deleted_at)
      .toArray();

    const paidAmount = activePayments.reduce((sum, p) => sum + p.amount, 0);
    await db.invoices.put({
      ...invoice,
      paid_amount: paidAmount,
      payment_status: computePaymentStatus(invoice.total_amount, paidAmount),
      updated_at: now,
      sync_status: 'pending',
    });

    return payment;
  });
}

export async function softDeletePayment(paymentId: string): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction('rw', [db.invoices, db.payments], async () => {
    const payment = await db.payments.get(paymentId);
    if (!payment) return;

    await db.payments.put({
      ...payment,
      deleted_at: now,
      updated_at: now,
      sync_status: 'pending',
    });

    const invoice = await db.invoices.get(payment.invoice_id);
    if (!invoice) return;

    const activePayments = await db.payments
      .where('invoice_id')
      .equals(payment.invoice_id)
      .filter((p) => !p.deleted_at)
      .toArray();

    const paidAmount = activePayments.reduce((sum, p) => sum + p.amount, 0);
    await db.invoices.put({
      ...invoice,
      paid_amount: paidAmount,
      payment_status: computePaymentStatus(invoice.total_amount, paidAmount),
      updated_at: now,
      sync_status: 'pending',
    });
  });
}

export async function countPendingSync(): Promise<number> {
  const [c, i, it, p] = await Promise.all([
    db.customers.where('sync_status').anyOf('pending', 'failed').count(),
    db.invoices.where('sync_status').anyOf('pending', 'failed').count(),
    db.invoice_items.where('sync_status').anyOf('pending', 'failed').count(),
    db.payments.where('sync_status').anyOf('pending', 'failed').count(),
  ]);
  return c + i + it + p;
}
