-- Pagaro Invoice System - Initial Schema (v1)
-- Jalankan SQL ini di Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- Helper trigger untuk memperbarui updated_at secara otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- A. Tabel customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  address text not null default '',
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

-- B. Tabel invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  order_date date not null,
  due_date date null,
  subtotal numeric(12,0) not null default 0,
  discount numeric(12,0) not null default 0,
  total_amount numeric(12,0) not null default 0,
  paid_amount numeric(12,0) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'dp', 'paid')),
  production_status text not null default 'queue' check (production_status in ('queue', 'design', 'production', 'done', 'picked_up')),
  notes text not null default '',
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_order_date on public.invoices (order_date desc);
create index if not exists idx_invoices_customer_id on public.invoices (customer_id);
create index if not exists idx_invoices_updated_at on public.invoices (updated_at desc);

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

-- C. Tabel invoice_items
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  category text not null default 'sablon' check (category in ('sablon', 'sablon_kaos', 'jersey', 'bordir', 'lainnya')),
  item_name text not null,
  material text not null default '',
  size_breakdown jsonb not null default '{}'::jsonb,
  qty integer not null check (qty > 0),
  unit_price numeric(12,0) not null default 0,
  subtotal numeric(12,0) not null default 0,
  design_image_url text null,
  notes text not null default '',
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoice_items_invoice_id on public.invoice_items (invoice_id);

drop trigger if exists trg_invoice_items_updated_at on public.invoice_items;
create trigger trg_invoice_items_updated_at
before update on public.invoice_items
for each row execute function public.set_updated_at();

-- D. Tabel payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  payment_date date not null,
  amount numeric(12,0) not null check (amount > 0),
  payment_method text not null default 'cash' check (payment_method in ('cash', 'transfer', 'qris')),
  payment_type text not null default 'dp' check (payment_type in ('dp', 'termin', 'pelunasan')),
  proof_image_url text null,
  notes text not null default '',
  deleted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_invoice_id on public.payments (invoice_id);
create index if not exists idx_payments_payment_date on public.payments (payment_date desc);

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
before update on public.payments
for each row execute function public.set_updated_at();

-- Hak akses tabel (GRANT) untuk role authenticated
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.invoices to authenticated;
grant select, insert, update, delete on table public.invoice_items to authenticated;
grant select, insert, update, delete on table public.payments to authenticated;

-- Row Level Security (RLS): hanya authenticated user (Single Role Admin)
alter table public.customers enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Authenticated full access customers" on public.customers;
create policy "Authenticated full access customers"
on public.customers
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated full access invoices" on public.invoices;
create policy "Authenticated full access invoices"
on public.invoices
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated full access invoice_items" on public.invoice_items;
create policy "Authenticated full access invoice_items"
on public.invoice_items
for all
to authenticated
using (true)
with check (true);

drop policy if exists "Authenticated full access payments" on public.payments;
create policy "Authenticated full access payments"
on public.payments
for all
to authenticated
using (true)
with check (true);

-- Optional Storage Bucket untuk foto desain & bukti transfer
insert into storage.buckets (id, name, public)
values ('pagaro-assets', 'pagaro-assets', false)
on conflict (id) do nothing;

drop policy if exists "Authenticated manage pagaro-assets" on storage.objects;
create policy "Authenticated manage pagaro-assets"
on storage.objects
for all
to authenticated
using (bucket_id = 'pagaro-assets')
with check (bucket_id = 'pagaro-assets');
