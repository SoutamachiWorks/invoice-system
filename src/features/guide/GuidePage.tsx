import {
  PlayCircle,
  Store,
  ReceiptText,
  Wallet,
  Share2,
  WifiOff,
  FileSpreadsheet,
  Smartphone,
} from 'lucide-react';
import { Button } from '../../components/Button';

interface GuidePageProps {
  onReplayOnboarding: () => void;
  onGoToInvoices: () => void;
  onGoToReports: () => void;
}

export function GuidePage({
  onReplayOnboarding,
  onGoToInvoices,
  onGoToReports,
}: GuidePageProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Panduan Pemakaian Kasir
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Dokumentasi langkah demi langkah untuk operasional harian toko konveksi Pagaro.
          </p>
        </div>

        <Button variant="primary" onClick={onReplayOnboarding}>
          <PlayCircle className="w-4 h-4" aria-hidden="true" />
          <span>Putar Panduan Langkah Awal</span>
        </Button>
      </div>

      {/* Quick Overview Banner */}
      <div className="pagaro-brand-gradient text-white rounded-xl p-5 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-100">
          Alur Singkat Sehari-Hari
        </p>
        <p className="text-base sm:text-lg font-bold leading-snug">
          Buat Nota Order -&gt; Catat DP -&gt; Kirim Nota PNG ke WhatsApp -&gt; Update Produksi -&gt; Catat Pelunasan -&gt; Download Excel Bulanan.
        </p>
        <p className="text-xs sm:text-sm text-red-100/90">
          Seluruh langkah tetap berjalan lancar baik saat perangkat terhubung internet maupun sedang offline.
        </p>
      </div>

      {/* Detailed Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">1. Mengatur Info Kop Nota Toko</h2>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>
              Klik menu <strong className="text-[var(--text-primary)]">Info Kop Nota</strong> di bagian bawah sidebar kiri (PC) atau ikon toko di pojok kanan atas (HP).
            </li>
            <li>Isi Nama Toko, Layanan, Nomor WhatsApp, Alamat, dan Info Rekening pembayaran.</li>
            <li>Klik <strong className="text-[var(--text-primary)]">Simpan Info Kop</strong>. Data ini otomatis muncul di nota PNG, PDF, dan cetak kasir.</li>
          </ol>
        </section>

        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <ReceiptText className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">2. Membuat Nota Pesanan Baru</h2>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>
              Klik <strong className="text-[var(--text-primary)]">Buat Nota Baru</strong>, lalu ketik langsung nama pelanggan dan nomor WA (opsional). Jika pelanggan sudah pernah order, pilih namanya dari daftar saran.
            </li>
            <li>
              Pilih kategori item: <strong className="text-[var(--text-primary)]">Sablon Saja</strong>, <strong className="text-[var(--text-primary)]">Sablon + Kaos</strong>, <strong className="text-[var(--text-primary)]">Jersey</strong>, <strong className="text-[var(--text-primary)]">Bordir</strong>, atau <strong className="text-[var(--text-primary)]">Lainnya</strong>.
            </li>
            <li>
              Isi rincian ukuran (<span className="font-mono-code">S, M, L, XL, XXL</span> atau tambah ukuran lain seperti <span className="font-mono-code">3XL</span>). Total pcs dan subtotal otomatis terhitung.
            </li>
            <li>Jika pelanggan langsung bayar DP, centang opsi DP awal di bagian bawah sebelum menyimpan.</li>
          </ol>
          <div className="pt-1">
            <Button variant="secondary" size="sm" onClick={onGoToInvoices}>
              Buka Halaman Nota Order
            </Button>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Share2 className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">3. Kirim Nota ke WhatsApp, PDF & Cetak</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>
              Buka salah satu nota, lalu pilih tab <strong className="text-[var(--text-primary)]">Kirim WA / Cetak Nota</strong>.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Di HP:</strong> klik <strong className="text-[var(--text-primary)]">Kirim WA / Share PNG</strong> untuk langsung mengirim gambar nota ke WhatsApp.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Di PC:</strong> klik <strong className="text-[var(--text-primary)]">Copy Gambar</strong> lalu tekan <span className="font-mono-code">Ctrl+V</span> di WhatsApp Web, atau klik <strong className="text-[var(--text-primary)]">Download PNG</strong>.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">Instansi / Kasir:</strong> gunakan tombol <strong className="text-[var(--text-primary)]">PDF A5</strong>, <strong className="text-[var(--text-primary)]">PDF A4</strong>, <strong className="text-[var(--text-primary)]">Cetak</strong>, <strong className="text-[var(--text-primary)]">Thermal 80mm</strong>, atau <strong className="text-[var(--text-primary)]">Thermal 58mm</strong>.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">4. Update Status Produksi & Pembayaran</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>
              Buka detail nota pada tab <strong className="text-[var(--text-primary)]">Produksi & Pembayaran</strong>.
            </li>
            <li>
              Klik tahap produksi untuk memperbarui status: <strong className="text-[var(--text-primary)]">Antrean</strong>, <strong className="text-[var(--text-primary)]">Desain</strong>, <strong className="text-[var(--text-primary)]">Produksi</strong>, <strong className="text-[var(--text-primary)]">Selesai</strong>, hingga <strong className="text-[var(--text-primary)]">Diambil</strong>.
            </li>
            <li>
              Klik <strong className="text-[var(--text-primary)]">Catat Pembayaran</strong> saat menerima DP, termin, atau pelunasan. Sisa tagihan dan status bayar dihitung otomatis.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">5. Cara Kerja Offline & Sinkronisasi</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>Login pertama kali wajib saat ada internet. Setelah itu, aplikasi tetap bisa dibuka dan dipakai meski tanpa internet.</li>
            <li>
              Data yang dibuat saat offline akan ditandai <strong className="text-[var(--text-primary)]">menunggu sync</strong> di bar bagian atas.
            </li>
            <li>Begitu internet kembali tersambung, data otomatis dikirim ke database cloud (atau klik tombol <strong className="text-[var(--text-primary)]">Sync Sekarang</strong>).</li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-bold">6. Rekap Laporan Excel Bulanan</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
            <li>
              Buka menu <strong className="text-[var(--text-primary)]">Laporan Excel</strong>, pilih Bulan dan Tahun yang diinginkan.
            </li>
            <li>
              Klik tombol <strong className="text-[var(--text-primary)]">Download Laporan_Konveksi_YYYY-MM.xlsx</strong>.
            </li>
            <li>
              File Excel berisi 2 sheet siap pakai: <strong className="text-[var(--text-primary)]">Uang Masuk (Cashflow)</strong> dan <strong className="text-[var(--text-primary)]">Rekap Order & Piutang</strong> lengkap dengan baris total.
            </li>
          </ul>
          <div className="pt-1">
            <Button variant="secondary" size="sm" onClick={onGoToReports}>
              Buka Halaman Laporan Excel
            </Button>
          </div>
        </section>
      </div>

      {/* PWA Install Card */}
      <section className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-bold">7. Install Aplikasi ke Layar Utama (HP & PC)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm text-[var(--text-secondary)]">
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3.5">
            <p className="font-bold text-[var(--text-primary)] mb-1">HP Android (Chrome)</p>
            <p className="text-xs leading-relaxed">
              Ketuk menu titik tiga di kanan atas browser, lalu pilih <strong>Install app</strong> atau <strong>Tambahkan ke layar utama</strong>.
            </p>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3.5">
            <p className="font-bold text-[var(--text-primary)] mb-1">iPhone (Safari)</p>
            <p className="text-xs leading-relaxed">
              Ketuk ikon <strong>Share</strong> di bagian bawah layar Safari, lalu pilih <strong>Add to Home Screen</strong>.
            </p>
          </div>
          <div className="rounded-lg bg-[var(--bg-subtle)] p-3.5">
            <p className="font-bold text-[var(--text-primary)] mb-1">Komputer / Laptop</p>
            <p className="text-xs leading-relaxed">
              Klik ikon <strong>Install</strong> di ujung kanan address bar Chrome atau Edge untuk membuka seperti aplikasi desktop.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
