import { useState } from 'react';
import {
  Store,
  ReceiptText,
  Share2,
  ClipboardCheck,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  onFinish: () => void;
}

interface OnboardingStep {
  title: string;
  subtitle: string;
  icon: typeof Store;
  points: string[];
  tip: string;
}

const STEPS: OnboardingStep[] = [
  {
    title: '1. Lengkapi Info Kop Nota Toko',
    subtitle: 'Dilakukan sekali saja di awal agar nota langsung rapi saat dicetak atau dikirim.',
    icon: Store,
    points: [
      'Buka menu Info Kop Nota (di sidebar kiri PC atau ikon toko di pojok kanan atas HP).',
      'Isi Nama Toko, Nomor WhatsApp, Alamat, dan Info Rekening pembayaran.',
      'Semua info tersebut otomatis muncul di bagian atas nota PNG, PDF, dan hasil cetak.',
    ],
    tip: 'Info kop nota bisa diubah kapan saja jika nomor WA atau rekening berubah.',
  },
  {
    title: '2. Buat Nota Order & Rincian Ukuran',
    subtitle: 'Alur kasir dibuat singkat tanpa perlu tambah pelanggan di menu terpisah.',
    icon: ReceiptText,
    points: [
      'Klik tombol Buat Nota Baru, lalu ketik langsung nama pelanggan dan nomor WA (opsional).',
      'Jika pelanggan pernah order sebelumnya, klik namanya dari daftar saran otomatis.',
      'Pilih kategori (Sablon Saja, Sablon + Kaos, Jersey, Bordir, atau Lainnya), lalu isi jumlah per ukuran (S, M, L, XL, XXL, atau tambah ukuran khusus seperti 3XL).',
      'Centang opsi DP awal di bagian bawah jika pelanggan langsung membayar uang muka.',
    ],
    tip: 'Untuk jasa Sablon Saja tanpa rincian ukuran, kosongkan kotak ukuran lalu isi langsung Total Qty.',
  },
  {
    title: '3. Kirim Nota ke WhatsApp atau Cetak',
    subtitle: 'Semua nota diproses langsung di perangkat, jadi tetap bisa dibuat saat tanpa internet.',
    icon: Share2,
    points: [
      'Setelah nota tersimpan, buka tab Kirim WA / Cetak Nota.',
      'Di HP: klik Kirim WA / Share PNG untuk langsung membagikan gambar nota ke WhatsApp pelanggan.',
      'Di PC: klik Copy Gambar lalu paste (Ctrl+V) di WhatsApp Web, atau pilih Download PNG.',
      'Untuk kebutuhan instansi/kantor tersedia PDF A5 & PDF A4, dan untuk printer kasir tersedia Cetak Thermal 58mm / 80mm.',
    ],
    tip: 'Tampilan nota sengaja memakai latar putih bersih agar hemat tinta saat dicetak.',
  },
  {
    title: '4. Update Produksi & Catat Pelunasan',
    subtitle: 'Pantau pesanan yang sedang dikerjakan dan sisa tagihan yang belum lunas.',
    icon: ClipboardCheck,
    points: [
      'Klik salah satu nota di menu Ringkasan atau Nota Order.',
      'Pilih tahap produksi saat ini: Antrean, Desain, Produksi, Selesai, hingga Diambil.',
      'Saat pelanggan membayar termin atau pelunasan, klik Catat Pembayaran lalu pilih Tunai, Transfer, atau QRIS.',
      'Status nota otomatis berubah dari Belum Bayar ke DP hingga Lunas.',
    ],
    tip: 'Gunakan tombol "Isi Lunas" di form pembayaran agar tidak perlu mengetik nominal sisa tagihan secara manual.',
  },
  {
    title: '5. Aman Saat Offline & Rekap Excel Bulanan',
    subtitle: 'Transaksi tetap jalan meski internet mati, dan laporan bulanan siap dalam 1 klik.',
    icon: FileSpreadsheet,
    points: [
      'Jika internet terputus, Anda tetap bisa membuat nota dan mencatat pembayaran seperti biasa.',
      'Data tersimpan aman di perangkat dan otomatis terkirim ke server begitu internet kembali menyala (atau tekan tombol Sync Sekarang).',
      'Di akhir bulan, buka menu Laporan Excel lalu unduh file .xlsx berisi 2 sheet: Uang Masuk (Cashflow) dan Rekap Order & Piutang.',
    ],
    tip: 'Anda bisa membaca panduan lengkap atau memutar ulang langkah ini kapan saja lewat menu Panduan.',
  },
];

export function OnboardingModal({ open, onClose, onFinish }: OnboardingModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === STEPS.length - 1;

  const handleClose = () => {
    setStepIndex(0);
    onClose();
  };

  const handleComplete = () => {
    setStepIndex(0);
    onFinish();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Selamat Datang di Pagaro Invoice"
      subtitle={`Panduan singkat penggunaan sistem (${stepIndex + 1} dari ${STEPS.length})`}
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        {/* Progress Indicator */}
        <div
          className="grid grid-cols-5 gap-1.5"
          role="progressbar"
          aria-valuenow={stepIndex + 1}
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-label="Progres panduan awal"
        >
          {STEPS.map((step, idx) => (
            <button
              key={step.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Langkah ${idx + 1}: ${step.title}`}
              className={`h-2 rounded-sm transition-colors ${
                idx <= stepIndex
                  ? 'bg-red-700 dark:bg-red-600'
                  : 'bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700'
              }`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="pagaro-brand-gradient text-white w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                {current.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                {current.subtitle}
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-[var(--text-primary)] pl-1">
            {current.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-red-700 dark:bg-red-500 mt-2 shrink-0"
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Tips:</strong> {current.tip}
          </div>
        </div>

        {/* Navigation Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={handleComplete}>
            Lewati panduan
          </Button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </Button>
            )}

            {isLast ? (
              <Button variant="primary" size="sm" onClick={handleComplete}>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Mengerti, Mulai Pakai</span>
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setStepIndex((prev) => Math.min(STEPS.length - 1, prev + 1))}
              >
                <span>Lanjut</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
