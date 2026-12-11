# Instruction Blueprint — Aplikasi Invoice & Nota Konveksi (Sablon, Jersey, Bordir)

Dokumen ini adalah panduan teknis dan batasan ruang lingkup (single source of truth) agar proses pembuatan aplikasi tetap fokus, ringan, mudah di-maintain, dan tidak melebar keluar dari target.

---

## 1. Tujuan & Target Produk

Membangun aplikasi **Invoice / Nota Pembayaran** khusus untuk **toko konveksi (sablon, jersey, dan bordir)** dengan kriteria utama:
1. **Multi-Device (PC & HP):** Berjalan mulus di browser desktop maupun HP (tampilan responsif & bisa di-install sebagai PWA).
2. **Offline-First & Online Sync:** Tetap bisa membuat nota, mencatat pembayaran, dan melihat data saat tidak ada internet, lalu otomatis sinkron ke database cloud saat online.
3. **Database Terstruktur + Rekap Excel Bulanan:** Semua transaksi tersimpan aman di database cloud, dan dapat diekspor menjadi laporan Excel (`.xlsx`) per bulan kapan saja.
4. **Ringan & Mudah Maintenance:** Satu codebase, minim infrastruktur server, cocok dikelola solo/freelance.

---

## 2. Batasan Scope (Anti Scope-Creep)

Agar MVP cepat selesai dan dipakai toko, **hindari fitur berikut pada fase awal (v1)**:
- ❌ Jangan membuat aplikasi Android/iOS native terpisah (cukup PWA).
- ❌ Jangan membuat sistem akuntansi lengkap (jurnal umum, neraca, pajak).
- ❌ Jangan membuat manajemen stok bahan baku/kain/tinta yang kompleks.
- ❌ Jangan menyimpan file `.xlsx` mentah per transaksi di database (simpan data terstruktur, lalu generate Excel secara dinamis).
- ❌ Jangan membuat link web publik cek nota/status produksi di v1 (disimpan untuk **Rencana v2** setelah v1 stabil dipakai).

---

## 3. Tech Stack Final (Locked)

| Komponen | Teknologi | Fungsi |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript | Ringan, cepat, type-safe |
| **Styling** | Tailwind CSS | UI responsif cepat untuk PC & HP |
| **PWA** | `vite-plugin-pwa` | Installable di HP/PC & caching aset offline |
| **Offline Database** | IndexedDB via `Dexie.js` | Penyimpanan lokal & antrean sinkronisasi |
| **Cloud Backend & DB** | Supabase (PostgreSQL + Auth + Storage) | Database utama, login, dan simpan foto desain/bukti bayar |
| **Export Excel** | `exceljs` | Generate laporan bulanan `.xlsx` (multi-sheet & rapi) |
| **Cetak / Share Nota** | `html-to-image` + `jsPDF` / Print CSS | Share gambar PNG ke WA & export PDF (A4/A5) / cetak thermal (jalan offline) |
| **Hosting Frontend** | Cloudflare Pages / Vercel | Gratis, cepat, HTTPS otomatis (wajib untuk PWA) |

---

## 4. Desain Skema Database (PostgreSQL & Mirror IndexedDB)

Semua primary key menggunakan **UUID v4** yang di-generate di sisi client (`crypto.randomUUID()`) agar tidak terjadi bentrok ID saat input offline dari beberapa perangkat.

### A. Tabel `customers`
| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik pelanggan |
| `name` | `text` | Nama pelanggan / instansi / tim |
| `phone` | `text` | Nomor WhatsApp |
| `address` | `text` | Alamat (opsional) |
| `created_at` | `timestamptz` | Waktu dibuat |
| `updated_at` | `timestamptz` | Waktu terakhir diubah |

### B. Tabel `invoices` (Header Nota / Order)
| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik nota |
| `invoice_number` | `text` (Unique) | Format aman offline, misal: `INV-202612-7F3A` |
| `customer_id` | `uuid` (FK) | Relasi ke `customers.id` |
| `order_date` | `date` | Tanggal order |
| `due_date` | `date` | Estimasi selesai / jatuh tempo |
| `subtotal` | `numeric(12,0)` | Total sebelum diskon |
| `discount` | `numeric(12,0)` | Potongan harga (default `0`) |
| `total_amount` | `numeric(12,0)` | Total tagihan akhir |
| `paid_amount` | `numeric(12,0)` | Akumulasi total yang sudah dibayar |
| `payment_status` | `text` | `unpaid` \| `dp` \| `paid` |
| `production_status` | `text` | `queue` \| `design` \| `production` \| `done` \| `picked_up` |
| `notes` | `text` | Catatan umum nota |
| `created_at` | `timestamptz` | Waktu dibuat |
| `updated_at` | `timestamptz` | Waktu terakhir diubah |

### C. Tabel `invoice_items` (Detail Pesanan Konveksi)
| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik item |
| `invoice_id` | `uuid` (FK) | Relasi ke `invoices.id` (`ON DELETE CASCADE`) |
| `category` | `text` | `sablon` \| `jersey` \| `bordir` \| `lainnya` |
| `item_name` | `text` | Nama pesanan (misal: "Jersey Futsal Full Print") |
| `material` | `text` | Jenis bahan (misal: "Dryfit Milano", "Cotton Combed 30s") |
| `size_breakdown` | `jsonb` | Rincian ukuran, misal: `{"S": 2, "M": 10, "L": 8, "XL": 4}` |
| `qty` | `integer` | Total pcs (otomatis dari jumlah `size_breakdown` atau input manual) |
| `unit_price` | `numeric(12,0)` | Harga per pcs |
| `subtotal` | `numeric(12,0)` | `qty * unit_price` |
| `design_image_url` | `text` | URL foto desain (opsional) |
| `notes` | `text` | Catatan warna, posisi sablon/bordir, dll. |

### D. Tabel `payments` (Riwayat Pembayaran — Sumber Cashflow Excel)
| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | `uuid` (PK) | ID unik pembayaran |
| `invoice_id` | `uuid` (FK) | Relasi ke `invoices.id` (`ON DELETE CASCADE`) |
| `payment_date` | `date` | Tanggal uang diterima |
| `amount` | `numeric(12,0)` | Nominal dibayar |
| `payment_method` | `text` | `cash` \| `transfer` \| `qris` |
| `payment_type` | `text` | `dp` \| `termin` \| `pelunasan` |
| `proof_image_url` | `text` | URL bukti transfer (opsional) |
| `notes` | `text` | Catatan pembayaran |
| `created_at` | `timestamptz` | Waktu dibuat |

> **Catatan IndexedDB (Lokal):** Setiap tabel lokal di `Dexie.js` menyimpan kolom tambahan `sync_status: 'pending' | 'synced' | 'failed'` dan `deleted_at` (soft delete) untuk kebutuhan antrean sinkronisasi.

---

## 5. Arsitektur Offline-First & Sinkronisasi

1. **Write-Local First:**
   - Setiap aksi *Create / Update* langsung ditulis ke `Dexie.js` (IndexedDB) dengan `sync_status = 'pending'` dan `updated_at = new Date().toISOString()`.
   - UI membaca data langsung dari `Dexie.js` (`useLiveQuery`) sehingga terasa instan (0ms latency) baik saat online maupun offline.
2. **Background Sync (Push → Pull):**
   - Trigger sync berjalan otomatis saat: aplikasi dibuka, event `window.addEventListener('online', ...)`, atau saat user menekan tombol **"Sync Sekarang"**.
   - **Push:** Kirim semua record `sync_status = 'pending'` ke Supabase menggunakan `upsert` (berdasarkan `id` UUID). Jika berhasil, ubah status lokal menjadi `'synced'`.
   - **Pull:** Tarik data terbaru dari Supabase yang memiliki `updated_at > last_synced_at`, lalu simpan ke `Dexie.js` dengan status `'synced'`.
3. **Penanganan Konflik Sederhana:**
   - Gunakan strategi *Last-Write-Wins* berbasis timestamp `updated_at` agar logika tetap sederhana dan mudah di-debug.
4. **Upload Gambar Saat Offline:**
   - Foto desain/bukti transfer bersifat opsional. Jika offline, tampilkan info bahwa upload foto hanya bisa saat online (atau simpan sementara sebagai `Blob` di IndexedDB untuk di-upload saat sync).

---

## 6. Standar Format Export Excel Bulanan (`.xlsx`)

File bernama `Laporan_Konveksi_YYYY-MM.xlsx` dan memiliki **2 Sheet**:

1. **Sheet 1 — `Uang Masuk (Cashflow)`**
   - Sumber: tabel `payments` yang `payment_date`-nya berada di bulan terpilih.
   - Kolom: `No`, `Tanggal Bayar`, `No Nota`, `Pelanggan`, `Jenis Bayar (DP/Termin/Pelunasan)`, `Metode`, `Nominal`, `Catatan`.
   - Baris paling bawah: **Total Uang Masuk Bulan Ini**.

2. **Sheet 2 — `Rekap Order & Piutang`**
   - Sumber: tabel `invoices` yang `order_date`-nya berada di bulan terpilih.
   - Kolom: `No`, `Tgl Order`, `No Nota`, `Pelanggan`, `Ringkasan Item`, `Total Tagihan`, `Sudah Dibayar`, `Sisa Piutang`, `Status Bayar`, `Status Produksi`.
   - Baris paling bawah: **Total Omzet**, **Total Terbayar**, **Total Sisa Piutang**.

---

## 7. Standar Pengiriman Nota ke Konsumen (v1)

Semua format nota diproses **100% di sisi client (browser)** sehingga tetap bisa dibuat saat **offline**:
1. **Gambar Nota (PNG) — Utama untuk Harian / WhatsApp:**
   - Di-generate via `html-to-image` dengan tampilan rapi (info toko, detail item & breakdown ukuran, rincian DP/cicilan, sisa tagihan, dan badge status `DP` / `LUNAS`).
   - Di HP mendukung **Web Share API** (1 klik langsung pilih WhatsApp); di PC menyediakan tombol **Download PNG** / **Copy Gambar** untuk paste ke WhatsApp Web.
2. **File PDF (A4/A5) & Cetak — Pelengkap untuk Instansi/Kantor & Kasir:**
   - Mendukung **Export PDF** rapi (format A4/A5) untuk kebutuhan SPJ/reimburse kantor, sekolah, atau panitia event.
   - Mendukung **Cetak langsung** via browser (termasuk layout kertas thermal 58mm/80mm jika toko memakai printer kasir).

> **Rencana v2 (Setelah v1 Stabil Dipakai):**
> - **Link Web Publik Cek Nota & Status Produksi** (misal `/cek/{token}`) agar pelanggan dapat memantau status pembayaran dan progres produksi (*Desain → Produksi → Selesai*) secara *live* menggunakan token unik yang aman.
> - Auto-backup file Excel bulanan ke Supabase Storage tiap akhir bulan.
> - Direct print Bluetooth printer thermal & multi-user role (`Owner` vs `Kasir`).

---

## 8. Struktur Folder Project yang Disarankan

```text
src/
├── components/         # Komponen UI reusable (Button, Modal, Badge, SyncStatusBar)
├── features/
│   ├── auth/           # Halaman Login & guard autentikasi
│   ├── dashboard/      # Ringkasan omzet, uang masuk, piutang bulan berjalan
│   ├── customers/      # Daftar & form pelanggan
│   ├── invoices/       # Form buat nota, breakdown ukuran, detail, preview WA/cetak
│   ├── payments/       # Form input DP/termin/pelunasan & riwayat bayar
│   └── reports/        # Filter bulan & generator Excel (.xlsx)
├── lib/
│   ├── db.ts           # Konfigurasi Dexie.js (IndexedDB)
│   ├── supabase.ts     # Inisialisasi Supabase client
│   ├── sync.ts         # Engine sinkronisasi Offline <-> Supabase
│   └── excel.ts        # Logic generate file ExcelJS
├── types/              # TypeScript interfaces (Customer, Invoice, Item, Payment)
├── utils/              # Formatter Rupiah, tanggal, generator nomor nota & UUID
├── App.tsx
└── main.tsx
```

---

## 9. Aturan Anti-AI Slop (`miqdadbadjuber/anti-slop`) & Prinsip KISS

Aplikasi ini adalah **alat kerja operasional toko konveksi**, bukan template SaaS generik. Pengembangan wajib mengikuti skill **[miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop)** (sebagai filter saat *generate* maupun *audit* setelah selesai) dipadukan dengan prinsip **KISS**:

### A. Standar `anti-slop` yang Diterapkan
- **`antislop-ui`:** Hindari klise UI generik AI (gradasi neon/ungu, *bento grid* tidak perlu, garis dekoratif warna-warni di kiri kartu, *glassmorphism* berlebihan, ikon generik yang tidak fungsional). Fokus ke tampilan kasir yang bersih, kontras tinggi, `tabular-nums` untuk nominal Rupiah/qty, serta nota PNG/PDF yang autentik dan hemat tinta.
- **`antislop-copywriting`:** Gunakan bahasa operasional toko yang singkat dan jelas. Tanpa basa-basi marketing, tanpa *buzzword*, dan tanpa angka/statistik palsu.
- **`antislop-human`:** Pastikan kontras warna terbaca jelas, navigasi keyboard & *focus state* berfungsi baik (penting untuk input cepat di PC).
- **`antislop-layoutmobile` / `antislop-pixel`:** Pastikan layout responsif rapi di layar HP maupun PC tanpa *horizontal overflow*, dengan ukuran *tap target* tombol yang nyaman ditekan jempol.
- **`antislop-code`:** Tanpa komentar kode yang mengulang hal sepele, tanpa *boilerplate* berlebih, dan tanpa *dead code*.

### B. Prinsip KISS (*Keep It Simple, Stupid*)
- **Utamakan solusi paling sederhana yang bekerja dengan baik:**
  - Pakai `useState` + `useLiveQuery` (Dexie) saja tanpa library state management berat (Redux, dll.).
  - Tanpa arsitektur berlapis-lapis (*repository/service/factory/adapter*) untuk CRUD sederhana—cukup pisahkan fungsi DB/sync di `lib/` dan tampilan di `features/`.
  - Alur klik kasir harus sependek mungkin (buat nota → simpan → kirim WA/cetak tanpa wizard berbelit).
- **Tanpa over-engineering:** Jangan membuat abstraksi atau wrapper generik untuk logika yang hanya dipakai 1–2 kali.
- **Strict TypeScript:** Hindari pemakaian `any`; semua bentuk data nota, item konveksi, dan pembayaran harus bertipe jelas.

---

## 10. Aturan Kualitas & Maintenance (Engineering Rules)

- **Nominal uang selalu integer (Rupiah tanpa desimal)** agar tidak ada bug floating-point (`0.1 + 0.2`).
- **Mobile-first UI:** Pastikan tombol utama (Buat Nota, Catat Bayar, Share WA) mudah dijangkau ibu jari di layar HP, dan tetap rapi di layar PC.
- **Validasi input wajib ada:** Tidak boleh membuat pembayaran lebih besar dari sisa tagihan (kecuali ada konfirmasi), tidak boleh simpan nota tanpa minimal 1 item.
- **Keamanan & Login (Opsi 1 — Single Role `Admin`):**
  - Login menggunakan **Email & Password** via Supabase Auth (tanpa tombol *Register/Sign Up* di aplikasi; akun dibuat langsung lewat dashboard Supabase oleh pemilik toko).
  - Semua user yang berhasil login (`authenticated`) memiliki peran `Admin` dengan akses penuh.
  - Sesi login tetap tersimpan di browser agar kasir tetap bisa mengakses aplikasi saat **offline** setelah login pertama kali (saat online).
  - Aktifkan **Row Level Security (RLS)** di semua tabel Supabase dengan policy khusus `authenticated` user.
