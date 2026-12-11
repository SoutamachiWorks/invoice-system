import ExcelJS from 'exceljs';
import { db } from './db';
import {
  formatDateId,
  formatMonthYearId,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
} from '../utils/format';

const RUPIAH_FORMAT = '"Rp "#,##0';

function styleHeaderRow(row: ExcelJS.Row): void {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF991B1B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF7F1D1D' } },
      bottom: { style: 'thin', color: { argb: 'FF7F1D1D' } },
      left: { style: 'thin', color: { argb: 'FF7F1D1D' } },
      right: { style: 'thin', color: { argb: 'FF7F1D1D' } },
    };
  });
}

function styleTotalRow(row: ExcelJS.Row): void {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FF111113' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF4F4F5' },
    };
    cell.border = {
      top: { style: 'medium', color: { argb: 'FF111113' } },
      bottom: { style: 'double', color: { argb: 'FF111113' } },
    };
  });
}

export async function exportMonthlyExcel(year: number, month: number): Promise<string> {
  const monthStr = String(month).padStart(2, '0');
  const prefix = `${year}-${monthStr}`;
  const periodLabel = formatMonthYearId(year, month);

  const [customers, allInvoices, allItems, allPayments] = await Promise.all([
    db.customers.filter((c) => !c.deleted_at).toArray(),
    db.invoices.filter((inv) => !inv.deleted_at).toArray(),
    db.invoice_items.filter((it) => !it.deleted_at).toArray(),
    db.payments.filter((p) => !p.deleted_at).toArray(),
  ]);

  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const invoiceMap = new Map(allInvoices.map((inv) => [inv.id, inv]));
  const itemsByInvoice = new Map<string, typeof allItems>();
  for (const item of allItems) {
    const list = itemsByInvoice.get(item.invoice_id) ?? [];
    list.push(item);
    itemsByInvoice.set(item.invoice_id, list);
  }

  const monthPayments = allPayments
    .filter((p) => p.payment_date.startsWith(prefix))
    .sort((a, b) => a.payment_date.localeCompare(b.payment_date));

  const monthInvoices = allInvoices
    .filter((inv) => inv.order_date.startsWith(prefix))
    .sort((a, b) => a.order_date.localeCompare(b.order_date));

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Pagaro Invoice';
  workbook.created = new Date();

  // Sheet 1: Uang Masuk (Cashflow)
  const cashflowSheet = workbook.addWorksheet('Uang Masuk (Cashflow)');
  cashflowSheet.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'Tanggal Bayar', key: 'date', width: 16 },
    { header: 'No Nota', key: 'invoiceNumber', width: 18 },
    { header: 'Pelanggan', key: 'customer', width: 24 },
    { header: 'Jenis Bayar', key: 'type', width: 15 },
    { header: 'Metode', key: 'method', width: 13 },
    { header: 'Nominal', key: 'amount', width: 18 },
    { header: 'Catatan', key: 'notes', width: 28 },
  ];

  cashflowSheet.spliceRows(1, 0, [`PAGARO KONVEKSI - UANG MASUK (${periodLabel.toUpperCase()})`], []);
  cashflowSheet.mergeCells('A1:H1');
  const cfTitle = cashflowSheet.getCell('A1');
  cfTitle.font = { bold: true, size: 13, color: { argb: 'FF111113' } };
  cfTitle.alignment = { vertical: 'middle', horizontal: 'left' };

  styleHeaderRow(cashflowSheet.getRow(3));

  let totalCashflow = 0;
  monthPayments.forEach((payment, idx) => {
    const inv = invoiceMap.get(payment.invoice_id);
    const customer = inv ? customerMap.get(inv.customer_id) : undefined;
    totalCashflow += payment.amount;

    const row = cashflowSheet.addRow({
      no: idx + 1,
      date: formatDateId(payment.payment_date),
      invoiceNumber: inv?.invoice_number ?? '-',
      customer: customer?.name ?? '-',
      type: PAYMENT_TYPE_LABELS[payment.payment_type],
      method: PAYMENT_METHOD_LABELS[payment.payment_method],
      amount: payment.amount,
      notes: payment.notes || '-',
    });
    row.getCell('no').alignment = { horizontal: 'center' };
    row.getCell('amount').numFmt = RUPIAH_FORMAT;
    row.getCell('amount').alignment = { horizontal: 'right' };
  });

  const cfTotalRow = cashflowSheet.addRow({
    no: '',
    date: '',
    invoiceNumber: '',
    customer: 'TOTAL UANG MASUK BULAN INI',
    type: '',
    method: '',
    amount: totalCashflow,
    notes: '',
  });
  styleTotalRow(cfTotalRow);
  cfTotalRow.getCell('amount').numFmt = RUPIAH_FORMAT;
  cfTotalRow.getCell('amount').alignment = { horizontal: 'right' };

  // Sheet 2: Rekap Order & Piutang
  const orderSheet = workbook.addWorksheet('Rekap Order & Piutang');
  orderSheet.columns = [
    { header: 'No', key: 'no', width: 6 },
    { header: 'Tgl Order', key: 'orderDate', width: 15 },
    { header: 'No Nota', key: 'invoiceNumber', width: 18 },
    { header: 'Pelanggan', key: 'customer', width: 22 },
    { header: 'Ringkasan Item', key: 'summary', width: 34 },
    { header: 'Total Tagihan', key: 'total', width: 18 },
    { header: 'Sudah Dibayar', key: 'paid', width: 18 },
    { header: 'Sisa Piutang', key: 'remaining', width: 18 },
    { header: 'Status Bayar', key: 'paymentStatus', width: 15 },
    { header: 'Status Produksi', key: 'productionStatus', width: 16 },
  ];

  orderSheet.spliceRows(1, 0, [`PAGARO KONVEKSI - REKAP ORDER & PIUTANG (${periodLabel.toUpperCase()})`], []);
  orderSheet.mergeCells('A1:J1');
  const orderTitle = orderSheet.getCell('A1');
  orderTitle.font = { bold: true, size: 13, color: { argb: 'FF111113' } };
  orderTitle.alignment = { vertical: 'middle', horizontal: 'left' };

  styleHeaderRow(orderSheet.getRow(3));

  let totalOmzet = 0;
  let totalPaid = 0;
  let totalRemaining = 0;

  monthInvoices.forEach((inv, idx) => {
    const customer = customerMap.get(inv.customer_id);
    const items = itemsByInvoice.get(inv.id) ?? [];
    const summary = items.map((it) => `${it.item_name} (${it.qty} pcs)`).join(', ') || '-';
    const remaining = Math.max(0, inv.total_amount - inv.paid_amount);

    totalOmzet += inv.total_amount;
    totalPaid += inv.paid_amount;
    totalRemaining += remaining;

    const row = orderSheet.addRow({
      no: idx + 1,
      orderDate: formatDateId(inv.order_date),
      invoiceNumber: inv.invoice_number,
      customer: customer?.name ?? '-',
      summary,
      total: inv.total_amount,
      paid: inv.paid_amount,
      remaining,
      paymentStatus: PAYMENT_STATUS_LABELS[inv.payment_status],
      productionStatus: PRODUCTION_STATUS_LABELS[inv.production_status],
    });
    row.getCell('no').alignment = { horizontal: 'center' };
    row.getCell('total').numFmt = RUPIAH_FORMAT;
    row.getCell('paid').numFmt = RUPIAH_FORMAT;
    row.getCell('remaining').numFmt = RUPIAH_FORMAT;
    row.getCell('total').alignment = { horizontal: 'right' };
    row.getCell('paid').alignment = { horizontal: 'right' };
    row.getCell('remaining').alignment = { horizontal: 'right' };
  });

  const orderTotalRow = orderSheet.addRow({
    no: '',
    orderDate: '',
    invoiceNumber: '',
    customer: 'TOTAL BULAN INI',
    summary: `${monthInvoices.length} nota`,
    total: totalOmzet,
    paid: totalPaid,
    remaining: totalRemaining,
    paymentStatus: '',
    productionStatus: '',
  });
  styleTotalRow(orderTotalRow);
  orderTotalRow.getCell('total').numFmt = RUPIAH_FORMAT;
  orderTotalRow.getCell('paid').numFmt = RUPIAH_FORMAT;
  orderTotalRow.getCell('remaining').numFmt = RUPIAH_FORMAT;
  orderTotalRow.getCell('total').alignment = { horizontal: 'right' };
  orderTotalRow.getCell('paid').alignment = { horizontal: 'right' };
  orderTotalRow.getCell('remaining').alignment = { horizontal: 'right' };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const fileName = `Laporan_Konveksi_${prefix}.xlsx`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);

  return fileName;
}
