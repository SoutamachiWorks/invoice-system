-- Menambahkan kategori 'sablon_kaos' (Sablon + Kaos) pada tabel invoice_items
alter table public.invoice_items
  drop constraint if exists invoice_items_category_check;

alter table public.invoice_items
  add constraint invoice_items_category_check
  check (category in ('sablon', 'sablon_kaos', 'jersey', 'bordir', 'lainnya'));
