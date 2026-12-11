import { useEffect, useRef, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, Share2, Copy, FileText, Printer, Check } from 'lucide-react';
import type { Customer, Invoice, InvoiceItem, Payment, StoreProfile } from '../../types';
import { Button } from '../../components/Button';
import {
  CATEGORY_LABELS,
  formatDateId,
  formatRupiah,
  formatSizeBreakdown,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
} from '../../utils/format';

interface InvoicePreviewProps {
  invoice: Invoice;
  customer: Customer | undefined;
  items: InvoiceItem[];
  payments: Payment[];
  storeProfile: StoreProfile;
}

const RECEIPT_WIDTH = 680;

export function InvoicePreview({
  invoice,
  customer,
  items,
  payments,
  storeProfile,
}: InvoicePreviewProps) {
  const previewWrapRef = useRef<HTMLDivElement | null>(null);
  const receiptRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [receiptHeight, setReceiptHeight] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const wrapEl = previewWrapRef.current;
    const receiptEl = receiptRef.current;
    if (!wrapEl || !receiptEl) return;

    const updateMetrics = () => {
      const available = wrapEl.clientWidth;
      if (available > 0) {
        setScale(Math.min(1, available / RECEIPT_WIDTH));
      }
      const h = receiptEl.offsetHeight;
      if (h > 0) {
        setReceiptHeight(h);
      }
    };

    updateMetrics();
    const observer = new ResizeObserver(updateMetrics);
    observer.observe(wrapEl);
    observer.observe(receiptEl);
    return () => observer.disconnect();
  }, [items, payments, invoice, storeProfile]);

  const remaining = Math.max(0, invoice.total_amount - invoice.paid_amount);

  const captureOptions = {
    pixelRatio: 2,
    width: RECEIPT_WIDTH,
    backgroundColor: '#ffffff',
    style: {
      transform: 'none',
      margin: '0',
    },
  };

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3200);
  };

  const handleDownloadPng = async () => {
    if (!receiptRef.current) return;
    setBusyAction('png');
    try {
      const dataUrl = await toPng(receiptRef.current, captureOptions);
      const link = document.createElement('a');
      link.download = `${invoice.invoice_number}.png`;
      link.href = dataUrl;
      link.click();
      showNotice('Gambar nota PNG berhasil diunduh.');
    } catch {
      showNotice('Gagal membuat gambar PNG. Coba ulangi.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSharePng = async () => {
    if (!receiptRef.current) return;
    setBusyAction('share');
    try {
      const blob = await toBlob(receiptRef.current, captureOptions);
      if (!blob) throw new Error('Blob kosong');
      const file = new File([blob], `${invoice.invoice_number}.png`, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Nota ${invoice.invoice_number} - ${storeProfile.name}`,
          text: `Nota pesanan ${invoice.invoice_number} (${customer?.name ?? 'Pelanggan'})`,
          files: [file],
        });
        showNotice('Nota dibagikan.');
      } else {
        await handleDownloadPng();
      }
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        showNotice('Share langsung tidak didukung di browser ini. Gunakan Download atau Copy PNG.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyPng = async () => {
    if (!receiptRef.current) return;
    setBusyAction('copy');
    try {
      const blob = await toBlob(receiptRef.current, captureOptions);
      if (!blob) throw new Error('Blob kosong');
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showNotice('Gambar nota disalin. Tinggal paste (Ctrl+V) di WhatsApp Web.');
      } else {
        showNotice('Browser tidak mendukung salin gambar otomatis. Gunakan Download PNG.');
      }
    } catch {
      showNotice('Gagal menyalin gambar ke clipboard.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportPdf = async (paperFormat: 'a4' | 'a5') => {
    if (!receiptRef.current) return;
    setBusyAction(`pdf-${paperFormat}`);
    try {
      const dataUrl = await toPng(receiptRef.current, captureOptions);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: paperFormat,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;
      const imgProps = pdf.getImageProperties(dataUrl);
      const maxW = pageWidth - margin * 2;
      const maxH = pageHeight - margin * 2;
      const ratio = Math.min(maxW / imgProps.width, maxH / imgProps.height);
      const renderW = imgProps.width * ratio;
      const renderH = imgProps.height * ratio;

      pdf.addImage(dataUrl, 'PNG', margin, margin, renderW, renderH);
      pdf.save(`${invoice.invoice_number}_${paperFormat.toUpperCase()}.pdf`);
      showNotice(`PDF ${paperFormat.toUpperCase()} berhasil diunduh.`);
    } catch {
      showNotice('Gagal membuat file PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrint = (mode: 'normal' | 'thermal-58' | 'thermal-80') => {
    document.body.classList.remove('print-thermal-58', 'print-thermal-80');
    if (mode === 'thermal-58') document.body.classList.add('print-thermal-58');
    if (mode === 'thermal-80') document.body.classList.add('print-thermal-80');
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('print-thermal-58', 'print-thermal-80');
    }, 500);
  };

  const statusStampText =
    invoice.payment_status === 'paid'
      ? 'LUNAS'
      : invoice.payment_status === 'dp'
      ? 'DP'
      : 'BELUM BAYAR';

  const statusStampStyle =
    invoice.payment_status === 'paid'
      ? 'border-emerald-700 text-emerald-800 bg-emerald-50'
      : invoice.payment_status === 'dp'
      ? 'border-amber-700 text-amber-900 bg-amber-50'
      : 'border-red-700 text-red-800 bg-red-50';

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="no-print flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={handleSharePng}
          disabled={busyAction !== null}
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span>{busyAction === 'share' ? 'Memproses...' : 'Kirim WA / Share PNG'}</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopyPng}
          disabled={busyAction !== null}
        >
          <Copy className="w-4 h-4" aria-hidden="true" />
          <span>{busyAction === 'copy' ? 'Menyalin...' : 'Copy Gambar'}</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleDownloadPng}
          disabled={busyAction !== null}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download PNG</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleExportPdf('a5')}
          disabled={busyAction !== null}
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>PDF A5</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => handleExportPdf('a4')}
          disabled={busyAction !== null}
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>PDF A4</span>
        </Button>

        <Button variant="secondary" size="sm" onClick={() => handlePrint('normal')}>
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Cetak</span>
        </Button>

        <Button variant="ghost" size="sm" onClick={() => handlePrint('thermal-80')}>
          <span>Thermal 80mm</span>
        </Button>

        <Button variant="ghost" size="sm" onClick={() => handlePrint('thermal-58')}>
          <span>Thermal 58mm</span>
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className="no-print flex items-center gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Printable / Exportable Receipt Canvas (fixed 680px desktop proportion, auto-scaled on phone preview) */}
      <div ref={previewWrapRef} className="w-full overflow-hidden pb-2">
        <div
          className="print-reset-scale mx-auto"
          style={{
            width: scale < 1 ? `${RECEIPT_WIDTH * scale}px` : `${RECEIPT_WIDTH}px`,
            height: receiptHeight ? `${receiptHeight * scale}px` : undefined,
          }}
        >
          <div
            className="print-reset-scale"
            style={{
              width: `${RECEIPT_WIDTH}px`,
              transform: scale < 1 ? `scale(${scale})` : 'none',
              transformOrigin: 'top left',
            }}
          >
            <div
              ref={receiptRef}
              className="print-only-area w-[680px] bg-white text-zinc-950 rounded-xl border border-zinc-300 overflow-hidden shadow-sm"
            >
              {/* Pagaro Brand Header Bar */}
              <div className="pagaro-brand-gradient-horizontal text-white px-6 py-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xl font-extrabold tracking-tight leading-none">
                    {storeProfile.name}
                  </p>
                  <p className="text-xs text-red-100 mt-1">{storeProfile.tagline}</p>
                  {(storeProfile.phone || storeProfile.address) && (
                    <p className="text-[11px] text-zinc-200 mt-1.5 leading-snug">
                      {[storeProfile.phone ? `WA: ${storeProfile.phone}` : '', storeProfile.address]
                        .filter(Boolean)
                        .join(' | ')}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] uppercase tracking-wider text-red-200 font-semibold">
                    Nota Pesanan
                  </p>
                  <p className="font-mono-code text-base font-semibold mt-0.5 whitespace-nowrap">
                    {invoice.invoice_number}
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Customer & Dates */}
                <div className="flex items-start justify-between gap-6 border-b border-zinc-200 pb-4">
                  <div className="space-y-0.5 text-sm min-w-0">
                    <p className="text-[11px] uppercase font-semibold text-zinc-500">Pelanggan</p>
                    <p className="font-bold text-zinc-950">{customer?.name ?? 'Pelanggan'}</p>
                    {customer?.phone && (
                      <p className="text-xs text-zinc-700 tabular-nums">WA: {customer.phone}</p>
                    )}
                    {customer?.address && (
                      <p className="text-xs text-zinc-600">{customer.address}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1.5 text-xs text-right shrink-0">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border-2 font-extrabold tracking-wide text-xs ${statusStampStyle}`}
                    >
                      {statusStampText}
                    </span>
                    <p className="text-zinc-700 tabular-nums whitespace-nowrap">
                      Tgl Order:{' '}
                      <strong className="text-zinc-950">{formatDateId(invoice.order_date)}</strong>
                    </p>
                    {invoice.due_date && (
                      <p className="text-zinc-700 tabular-nums whitespace-nowrap">
                        Estimasi Selesai:{' '}
                        <strong className="text-zinc-950">{formatDateId(invoice.due_date)}</strong>
                      </p>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div className="space-y-2">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b-2 border-zinc-900 text-zinc-700">
                        <th className="py-2 pr-3 font-bold">Item Pesanan</th>
                        <th className="py-2 px-2 text-right font-bold w-16 whitespace-nowrap">Qty</th>
                        <th className="py-2 px-2 text-right font-bold w-28 whitespace-nowrap">Harga</th>
                        <th className="py-2 pl-2 text-right font-bold w-32 whitespace-nowrap">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {items.map((item) => {
                        const sizeText = formatSizeBreakdown(item.size_breakdown);
                        return (
                          <tr key={item.id} className="align-top">
                            <td className="py-2.5 pr-3">
                              <p className="font-semibold text-zinc-950">
                                {item.item_name}{' '}
                                <span className="text-[11px] font-medium text-zinc-500">
                                  ({CATEGORY_LABELS[item.category]})
                                </span>
                              </p>
                              {item.material && (
                                <p className="text-xs text-zinc-600">Bahan: {item.material}</p>
                              )}
                              {sizeText && (
                                <p className="font-mono-code text-[11px] text-zinc-800 mt-0.5">
                                  Ukuran: {sizeText}
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-[11px] text-zinc-500 mt-0.5">Catatan: {item.notes}</p>
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums font-medium whitespace-nowrap">
                              {item.qty}
                            </td>
                            <td className="py-2.5 px-2 text-right tabular-nums text-zinc-700 whitespace-nowrap">
                              {formatRupiah(item.unit_price)}
                            </td>
                            <td className="py-2.5 pl-2 text-right tabular-nums font-semibold text-zinc-950 whitespace-nowrap">
                              {formatRupiah(item.subtotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Totals & Payment Summary */}
                <div className="grid grid-cols-2 gap-5 pt-2 border-t border-zinc-200">
                  <div className="space-y-2.5 text-xs min-w-0">
                    {payments.length > 0 && (
                      <div>
                        <p className="font-bold text-zinc-800 uppercase text-[11px] mb-1">
                          Riwayat Pembayaran
                        </p>
                        <ul className="space-y-1 text-zinc-700">
                          {payments.map((p) => (
                            <li key={p.id} className="flex justify-between gap-2 tabular-nums">
                              <span>
                                {formatDateId(p.payment_date)} ({PAYMENT_TYPE_LABELS[p.payment_type]} /{' '}
                                {PAYMENT_METHOD_LABELS[p.payment_method]})
                              </span>
                              <span className="font-semibold text-zinc-950 whitespace-nowrap">
                                {formatRupiah(p.amount)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {invoice.notes && (
                      <div className="pt-1">
                        <p className="font-bold text-zinc-800 uppercase text-[11px]">Catatan Nota</p>
                        <p className="text-zinc-600 mt-0.5 whitespace-pre-wrap">{invoice.notes}</p>
                      </div>
                    )}

                    {storeProfile.bankInfo && (
                      <div className="pt-1">
                        <p className="font-bold text-zinc-800 uppercase text-[11px]">Rekening Pembayaran</p>
                        <p className="text-zinc-700 mt-0.5">{storeProfile.bankInfo}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 text-sm tabular-nums bg-zinc-50 rounded-lg p-3.5 border border-zinc-200">
                    <div className="flex justify-between gap-2 text-zinc-700">
                      <span>Subtotal</span>
                      <span className="whitespace-nowrap">{formatRupiah(invoice.subtotal)}</span>
                    </div>
                    {invoice.discount > 0 && (
                      <div className="flex justify-between gap-2 text-red-700">
                        <span>Diskon</span>
                        <span className="whitespace-nowrap">-{formatRupiah(invoice.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2 font-bold text-base text-zinc-950 pt-1.5 border-t border-zinc-300">
                      <span>Total Tagihan</span>
                      <span className="whitespace-nowrap">{formatRupiah(invoice.total_amount)}</span>
                    </div>
                    <div className="flex justify-between gap-2 text-emerald-800 font-medium">
                      <span>Sudah Dibayar</span>
                      <span className="whitespace-nowrap">{formatRupiah(invoice.paid_amount)}</span>
                    </div>
                    <div className="flex justify-between gap-2 font-extrabold text-base pt-1.5 border-t border-zinc-300">
                      <span>Sisa Tagihan</span>
                      <span
                        className={`whitespace-nowrap ${
                          remaining > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatRupiah(remaining)}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 text-right pt-1">
                      Status: {PAYMENT_STATUS_LABELS[invoice.payment_status]}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-center text-zinc-500 pt-2 border-t border-zinc-200">
                  Terima kasih telah mempercayakan pesanan konveksi Anda kepada {storeProfile.name}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
