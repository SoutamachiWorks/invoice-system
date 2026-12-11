import type {
  ItemCategory,
  PaymentMethod,
  PaymentStatus,
  PaymentType,
  ProductionStatus,
  SizeBreakdown,
  StoreProfile,
} from '../types';

export const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

const STORE_PROFILE_KEY = 'pagaro_store_profile_v1';

export const DEFAULT_STORE_PROFILE: StoreProfile = {
  name: 'PAGARO',
  tagline: 'Konveksi Sablon, Jersey & Bordir',
  phone: '',
  address: '',
  bankInfo: '',
};

export function loadStoreProfile(): StoreProfile {
  try {
    const raw = localStorage.getItem(STORE_PROFILE_KEY);
    if (!raw) return DEFAULT_STORE_PROFILE;
    const parsed = JSON.parse(raw) as Partial<StoreProfile>;
    return {
      name: parsed.name?.trim() || DEFAULT_STORE_PROFILE.name,
      tagline: parsed.tagline?.trim() || DEFAULT_STORE_PROFILE.tagline,
      phone: parsed.phone?.trim() || '',
      address: parsed.address?.trim() || '',
      bankInfo: parsed.bankInfo?.trim() || '',
    };
  } catch {
    return DEFAULT_STORE_PROFILE;
  }
}

export function saveStoreProfile(profile: StoreProfile): void {
  localStorage.setItem(STORE_PROFILE_KEY, JSON.stringify(profile));
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateInvoiceNumber(orderDate?: string): string {
  const baseDate = orderDate ? new Date(`${orderDate}T00:00:00`) : new Date();
  const year = baseDate.getFullYear();
  const month = String(baseDate.getMonth() + 1).padStart(2, '0');
  const randomBytes = new Uint8Array(2);
  crypto.getRandomValues(randomBytes);
  const suffix = Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `INV-${year}${month}-${suffix}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysIsoDate(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return `${sign}Rp ${formatted}`;
}

export function parseIntegerInput(value: string): number {
  const digits = value.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Math.max(0, Number.parseInt(digits, 10) || 0);
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthYearId(year: number, month: number): string {
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function sumSizeBreakdown(breakdown: SizeBreakdown): number {
  return Object.values(breakdown).reduce((sum, qty) => sum + (Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 0), 0);
}

export function formatSizeBreakdown(breakdown: SizeBreakdown): string {
  const entries = Object.entries(breakdown).filter(([, qty]) => qty > 0);
  if (entries.length === 0) return '';
  return entries.map(([size, qty]) => `${size}:${qty}`).join(', ');
}

export function computePaymentStatus(totalAmount: number, paidAmount: number): PaymentStatus {
  if (paidAmount <= 0) return 'unpaid';
  if (paidAmount >= totalAmount && totalAmount > 0) return 'paid';
  return 'dp';
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  sablon: 'Sablon Saja',
  sablon_kaos: 'Sablon + Kaos',
  jersey: 'Jersey',
  bordir: 'Bordir',
  lainnya: 'Lainnya',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Belum Bayar',
  dp: 'DP',
  paid: 'Lunas',
};

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
  queue: 'Antrean',
  design: 'Desain',
  production: 'Produksi',
  done: 'Selesai',
  picked_up: 'Diambil',
};

export const PRODUCTION_STATUS_ORDER: ProductionStatus[] = [
  'queue',
  'design',
  'production',
  'done',
  'picked_up',
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Tunai',
  transfer: 'Transfer',
  qris: 'QRIS',
};

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  dp: 'DP',
  termin: 'Termin',
  pelunasan: 'Pelunasan',
};

export function normalizeWhatsappPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return digits;
}
