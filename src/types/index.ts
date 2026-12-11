export type SyncStatus = 'pending' | 'synced' | 'failed';

export type PaymentStatus = 'unpaid' | 'dp' | 'paid';

export type ProductionStatus = 'queue' | 'design' | 'production' | 'done' | 'picked_up';

export type ItemCategory = 'sablon' | 'sablon_kaos' | 'jersey' | 'bordir' | 'lainnya';

export type PaymentMethod = 'cash' | 'transfer' | 'qris';

export type PaymentType = 'dp' | 'termin' | 'pelunasan';

export type SizeBreakdown = Record<string, number>;

export interface SyncableRecord {
  sync_status: SyncStatus;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer extends SyncableRecord {
  id: string;
  name: string;
  phone: string;
  address: string;
}

export interface Invoice extends SyncableRecord {
  id: string;
  invoice_number: string;
  customer_id: string;
  order_date: string;
  due_date: string;
  subtotal: number;
  discount: number;
  total_amount: number;
  paid_amount: number;
  payment_status: PaymentStatus;
  production_status: ProductionStatus;
  notes: string;
}

export interface InvoiceItem extends SyncableRecord {
  id: string;
  invoice_id: string;
  category: ItemCategory;
  item_name: string;
  material: string;
  size_breakdown: SizeBreakdown;
  qty: number;
  unit_price: number;
  subtotal: number;
  design_image_url: string | null;
  notes: string;
}

export interface Payment extends SyncableRecord {
  id: string;
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_type: PaymentType;
  proof_image_url: string | null;
  notes: string;
}

export interface SyncMeta {
  key: string;
  value: string;
}

export interface StoreProfile {
  name: string;
  tagline: string;
  phone: string;
  address: string;
  bankInfo: string;
}

export type AppRoute = 'dashboard' | 'invoices' | 'customers' | 'reports' | 'guide';

export type ThemeMode = 'light' | 'dark';
