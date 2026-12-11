-- Memberikan hak akses tabel (GRANT) kepada role authenticated untuk sinkronisasi
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.customers to authenticated;
grant select, insert, update, delete on table public.invoices to authenticated;
grant select, insert, update, delete on table public.invoice_items to authenticated;
grant select, insert, update, delete on table public.payments to authenticated;
