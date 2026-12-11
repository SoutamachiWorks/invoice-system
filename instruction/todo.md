# TODO & Roadmap Pengerjaan — Aplikasi Invoice Konveksi

Gunakan checklist ini secara berurutan. Jangan melompat ke fase berikutnya sebelum **Target Selesai (DoD)** di fase berjalan terpenuhi.

---

## Fase 0: Setup Project & Infrastruktur
- [x] Inisialisasi project Vite + React + TypeScript (`npm create vite@latest`).
- [x] Install & konfigurasi Tailwind CSS.
- [x] Install library utama: `@supabase/supabase-js`, `dexie`, `dexie-react-hooks`, `exceljs`, `html-to-image`, `lucide-react`, `vite-plugin-pwa`.
- [x] Konfigurasi `vite-plugin-pwa` (manifest nama aplikasi, icon, warna tema, service worker auto-update).
- [x] Buat project baru di Supabase dan simpan `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` ke file `.env.local`.
- [x] Setup struktur folder sesuai `instruction.md`.

**Target Selesai (DoD):** Aplikasi jalan di `localhost`, Tailwind aktif, dan PWA manifest terbaca di Chrome DevTools.

---

## Fase 1: Database Cloud (Supabase) & Lokal (IndexedDB)
- [x] Buat SQL migration di Supabase untuk tabel: `customers`, `invoices`, `invoice_items`, `payments`. *(File `supabase/migrations/001_init.sql` siap dijalankan di Supabase SQL Editor)*
- [x] Aktifkan Row Level Security (RLS) pada semua tabel (hanya `authenticated` user yang bisa akses). *(Termasuk di `supabase/migrations/001_init.sql`)*
- [x] Buat bucket Storage di Supabase (opsional untuk foto desain & bukti transfer). *(Termasuk di `supabase/migrations/001_init.sql`)*
- [x] Definisikan TypeScript types di `src/types/`.
- [x] Buat schema database lokal di `src/lib/db.ts` menggunakan `Dexie.js` (termasuk field `sync_status` & `updated_at`).
- [x] Buat helper di `src/utils/`: format Rupiah, format tanggal Indonesia, generator UUID, dan generator nomor nota aman offline (`INV-YYYYMM-XXXX`).

**Target Selesai (DoD):** Tabel aktif di Supabase, dan fungsi simpan/baca data lokal di IndexedDB berhasil diuji.

---

## Fase 2: Autentikasi (1 Role Admin) & Layout Responsif (PC + HP)
- [ ] Buat akun Admin toko di Supabase Auth (dan matikan *Allow new users to sign up* di dashboard Supabase). *(Dilakukan pemilik toko di dashboard Supabase)*
- [x] Buat halaman Login sederhana (Email + Password, tanpa tombol Register) + mekanisme sesi tetap aktif saat offline.
- [x] Buat Layout utama responsif:
  - **Desktop (PC):** Sidebar navigasi kiri.
  - **Mobile (HP):** Bottom navigation bar.
- [x] Buat komponen **Status Bar Sync** (menampilkan indikator Online/Offline, jumlah data `pending`, dan tombol "Sync Sekarang").

**Target Selesai (DoD):** User bisa login, navigasi nyaman di layar HP & PC, dan indikator Online/Offline berubah otomatis saat internet dimatikan.

---

## Fase 3: Fitur Inti Nota Konveksi & Pembayaran
- [x] **Modul Pelanggan:** Daftar pelanggan, pencarian nama/WA, dan tambah/edit pelanggan.
- [x] **Form Buat / Edit Nota:**
  - Pilih atau tambah cepat pelanggan.
  - Tambah multi-item pesanan dengan kategori (`Sablon`, `Jersey`, `Bordir`, `Lainnya`).
  - Input jenis bahan & **breakdown ukuran** (`S`, `M`, `L`, `XL`, `XXL`, custom) yang otomatis menghitung total `qty` dan `subtotal`.
  - Input diskon & catatan nota.
  - Opsi langsung input **DP awal** saat pembuatan nota.
- [x] **Detail Nota & Status:**
  - Update status produksi (`Antrean` → `Desain` → `Produksi` → `Selesai` → `Diambil`).
  - Form tambah pembayaran (`DP`, `Termin`, `Pelunasan`) + metode (`Cash`, `Transfer`, `QRIS`).
  - Otomatis hitung ulang `paid_amount`, sisa tagihan, dan ubah `payment_status` (`unpaid` / `dp` / `paid`).
- [x] **Output & Pengiriman Nota (v1 — Jalan Offline & Online):**
  - Tampilan preview nota yang rapi (nama toko konveksi, detail ukuran, rincian DP/cicilan, sisa bayar, dan badge status `DP` / `LUNAS`).
  - Tombol **Share / Download Gambar Nota (PNG)** via `html-to-image` (Web Share API langsung ke WhatsApp di HP, download/copy gambar di PC).
  - Tombol **Export PDF (A4/A5)** untuk pelanggan instansi/kantor & **Cetak Nota** (mendukung print browser / kertas thermal 58mm atau 80mm).

**Target Selesai (DoD):** Admin bisa membuat nota konveksi lengkap dengan rincian ukuran, mencatat DP lalu pelunasan, dan menghasilkan gambar nota siap kirim WA.

---

## Fase 4: Engine Sinkronisasi Offline ↔ Online
- [x] Buat `src/lib/sync.ts` dengan fungsi:
  - `pushPendingChanges()`: kirim data `pending` dari IndexedDB ke Supabase (`upsert`).
  - `pullLatestChanges()`: ambil data terbaru dari Supabase berdasarkan `last_synced_at` lalu simpan ke IndexedDB.
- [x] Pasang auto-sync saat aplikasi dibuka dan saat event `online` terpicu.
- [x] Pastikan transaksi yang gagal sync tidak hilang dan tetap berstatus `pending` untuk dicoba ulang.
- [ ] **Uji Skenario Offline:** *(Siap diuji langsung setelah SQL migration & akun Admin aktif di Supabase)*
  1. Matikan internet (Airplane mode / DevTools Offline).
  2. Buat 1 nota baru + input pembayaran DP.
  3. Reload halaman → pastikan data masih ada.
  4. Nyalakan internet → pastikan data otomatis masuk ke tabel Supabase dan status berubah `synced`.

**Target Selesai (DoD):** Skenario offline penuh berjalan mulus tanpa kehilangan data dan tanpa duplikasi record.

---

## Fase 5: Dashboard Ringkasan & Export Excel Bulanan
- [x] Buat halaman Dashboard / Laporan dengan filter **Bulan & Tahun**.
- [x] Tampilkan 3 kartu ringkasan utama:
  - Total Omzet Bulan Ini
  - Total Uang Masuk (Cashflow) Bulan Ini
  - Total Sisa Piutang (Belum Lunas)
- [x] Implementasi `src/lib/excel.ts` menggunakan `ExcelJS`:
  - Sheet 1: `Uang Masuk (Cashflow)` + baris Total.
  - Sheet 2: `Rekap Order & Piutang` + baris Total Omzet, Terbayar, dan Piutang.
  - Styling dasar Excel: header bold, format angka Rupiah, lebar kolom otomatis.
- [ ] Uji download file `Laporan_Konveksi_YYYY-MM.xlsx` (baik saat online maupun offline) dan buka di Microsoft Excel / Google Sheets.

**Target Selesai (DoD):** File Excel bulanan ter-download rapi, angka cocok 100% dengan data di aplikasi dan database.

---

## Fase 6: Pengujian Akhir, Audit Anti-Slop & Deploy Production
- [x] Jalankan audit **miqdadbadjuber/anti-slop** (`antislop-ui`, `antislop-code`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`) untuk membersihkan kode/UI generik, masalah kontras, dan overflow mobile.
- [ ] Uji responsivitas di HP asli (Android/iOS) dan browser PC.
- [ ] Deploy frontend ke Cloudflare Pages atau Vercel (HTTPS aktif).
- [ ] Tes **Install PWA** ("Add to Home Screen") di HP dan PC, lalu uji buka aplikasi dalam kondisi tanpa internet.
- [x] Buat catatan singkat panduan pakai untuk admin/kasir toko. *(Lihat `PANDUAN_KASIR.md`)*

**Target Selesai (DoD):** Aplikasi live, ter-install di HP & PC toko, siap dipakai transaksi harian.

---

## Backlog / Rencana v2 (Kerjakan HANYA Setelah v1 Stabil Dipakai)
- [ ] **Link Web Publik Cek Nota & Status Produksi (v2):** Halaman publik berbasis token unik (RLS aman di Supabase) agar pelanggan bisa mengecek status pembayaran & progres produksi (*Desain → Produksi → Selesai*) secara *live*.
- [ ] Auto-backup file Excel bulanan ke Supabase Storage tiap akhir bulan (Cron / Edge Function).
- [ ] Upload & preview gambar desain jersey/sablon per item pesanan.
- [ ] Direct print Bluetooth ke printer thermal (Web Bluetooth API).
- [ ] Pembagian hak akses multi-user (`Owner` bisa lihat laporan & hapus nota, `Kasir` hanya input).
