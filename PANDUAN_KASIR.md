# Panduan Singkat Admin & Kasir - Pagaro Invoice

Panduan operasional harian untuk aplikasi nota konveksi Pagaro (sablon, jersey, dan bordir).

## 1. Persiapan Awal di Dashboard Supabase (Sekali Saja)
1. Buka **SQL Editor** di dashboard Supabase Anda (`https://sntmcxanvnlyenhsaaeo.supabase.co`).
2. Salin seluruh isi file `supabase/migrations/001_init.sql` lalu klik **Run**.
3. Masuk ke menu **Authentication > Providers > Email**:
   - Matikan opsi **Allow new users to sign up** agar orang luar tidak bisa mendaftar.
4. Masuk ke menu **Authentication > Users > Add user**:
   - Buat akun Admin (email & password) untuk toko Pagaro.

## 2. Login & Mode Offline
- Login pertama kali wajib dilakukan saat perangkat terhubung ke internet.
- Setelah berhasil login, sesi tersimpan di browser sehingga aplikasi tetap bisa dibuka dan dipakai saat **offline** (tanpa internet).
- Setiap nota, pelanggan, dan pembayaran yang dibuat saat offline langsung tersimpan di perangkat (IndexedDB) dan otomatis dikirim ke Supabase saat internet kembali aktif atau saat tombol **Sync Sekarang** ditekan.

## 3. Mengisi Info Kop Nota Toko
- Klik menu **Info Kop Nota** (di sidebar PC atau ikon toko di pojok kanan atas HP).
- Isi Nama Toko, Layanan, Nomor WhatsApp, Alamat, dan Info Rekening. Data ini otomatis tampil pada nota PNG, PDF, dan hasil cetak.

## 4. Alur Cepat Transaksi Harian
1. **Buat Nota:** Klik **Buat Nota Baru**, pilih pelanggan (atau klik **Tambah pelanggan cepat**).
2. **Input Item & Ukuran:** Pilih kategori (`Sablon`, `Jersey`, `Bordir`, `Lainnya`), isi nama pesanan, bahan, lalu masukkan jumlah per ukuran (`S`, `M`, `L`, `XL`, `XXL`, atau tambah ukuran khusus seperti `3XL`). Total qty dan subtotal dihitung otomatis.
3. **DP Awal (Opsional):** Centang **Sekalian catat DP / Pembayaran Awal sekarang** jika pelanggan langsung membayar DP.
4. **Kirim Nota ke WhatsApp / Cetak:** Setelah nota tersimpan, buka tab **Kirim WA / Cetak Nota**:
   - Di HP: klik **Kirim WA / Share PNG** untuk langsung berbagi ke WhatsApp.
   - Di PC: klik **Copy Gambar** lalu paste (`Ctrl+V`) di WhatsApp Web, atau klik **Download PNG**.
   - Untuk instansi/kantor: pilih **PDF A5** atau **PDF A4**.
   - Untuk printer kasir: pilih **Cetak**, **Thermal 80mm**, atau **Thermal 58mm**.
5. **Update Produksi & Pelunasan:** Buka nota dari daftar, klik tahap produksi (`Antrean`, `Desain`, `Produksi`, `Selesai`, `Diambil`), dan klik **Catat Pembayaran** saat pelanggan melakukan termin atau pelunasan.

## 5. Export Laporan Excel Bulanan
- Buka menu **Laporan Excel** (atau tombol **Download Excel** di halaman Ringkasan).
- Pilih **Bulan** dan **Tahun**, lalu klik **Download Laporan_Konveksi_YYYY-MM.xlsx**.
- File berisi 2 sheet:
  1. `Uang Masuk (Cashflow)`: seluruh pembayaran yang diterima pada bulan tersebut.
  2. `Rekap Order & Piutang`: seluruh order bulan tersebut beserta total omzet, terbayar, dan sisa piutang.

## 6. Install Sebagai Aplikasi (PWA)
- **Android (Chrome):** Buka alamat web aplikasi, ketuk menu titik tiga di kanan atas, lalu pilih **Tambahkan ke layar utama / Install app**.
- **iPhone (Safari):** Ketuk tombol **Share**, lalu pilih **Add to Home Screen**.
- **PC (Chrome/Edge):** Klik ikon **Install** di sebelah kanan address bar browser.
