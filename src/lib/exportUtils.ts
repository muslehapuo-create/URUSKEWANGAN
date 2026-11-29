import * as XLSX from 'xlsx';
import type { BudgetConfig, TransactionRecord } from '../types';
import { KIND_LABELS } from './constants';
import { formatMonthKeyLabel, getMonthKeyFromISO } from './dateUtils';

export function exportTransactionsToCSV(
  records: TransactionRecord[],
  filename = 'myexpense-rekod.csv'
) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const header = [
    'Tarikh',
    'Jenis Transaksi',
    'Kategori Utama',
    'Subkategori',
    'Keterangan',
    'Pembayar',
    'Sumber Wang',
    'Jumlah (RM)',
    'Tujuan Perbelanjaan',
    'No. Resit / Rujukan',
    'Catatan Tambahan',
    'Maklumat Lain',
  ];

  const rows = sorted.map((r) => [
    r.date,
    KIND_LABELS[r.kind],
    r.category,
    r.subcategory || '',
    r.note || '',
    r.payer,
    r.source || '',
    Number(r.amount).toFixed(2),
    r.purpose || '',
    r.receiptNo || '',
    r.extraNote || '',
    r.otherInfo || '',
  ]);

  const csvContent = [header, ...rows]
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\r\n');

  const blob = new Blob([`\ufeff${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsToExcel(
  records: TransactionRecord[],
  budgetConfig: BudgetConfig,
  filename = 'myexpense-laporan.xlsx',
  periodNote = ''
) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

  // Sheet 1: Laporan Transaksi
  const txRows: (string | number)[][] = [
    [
      'Tarikh',
      'Jenis Transaksi',
      'Kategori Utama',
      'Subkategori',
      'Keterangan',
      'Pembayar',
      'Sumber Wang',
      'Jumlah (RM)',
      'Tujuan Perbelanjaan',
      'No. Resit / Rujukan',
      'Catatan Tambahan',
      'Maklumat Lain',
    ],
  ];

  let totalIncome = 0;
  let totalExpense = 0;
  let totalSaving = 0;

  sorted.forEach((r) => {
    const amt = Number(r.amount || 0);
    if (r.kind === 'income') totalIncome += amt;
    if (r.kind === 'expense') totalExpense += amt;
    if (r.kind === 'saving') totalSaving += amt;

    txRows.push([
      r.date,
      KIND_LABELS[r.kind],
      r.category,
      r.subcategory || '-',
      r.note || '-',
      r.payer,
      r.source || '-',
      Number(amt.toFixed(2)),
      r.purpose || '-',
      r.receiptNo || '-',
      r.extraNote || '-',
      r.otherInfo || '-',
    ]);
  });

  txRows.push([]);
  txRows.push(['JUMLAH PENDAPATAN', '', '', '', '', '', '', Number(totalIncome.toFixed(2))]);
  txRows.push(['JUMLAH PERBELANJAAN', '', '', '', '', '', '', Number(totalExpense.toFixed(2))]);
  txRows.push(['JUMLAH SIMPANAN', '', '', '', '', '', '', Number(totalSaving.toFixed(2))]);
  txRows.push([
    'BAKI BERSIH',
    '',
    '',
    '',
    '',
    '',
    '',
    Number((totalIncome - totalExpense - totalSaving).toFixed(2)),
  ]);
  if (periodNote) {
    txRows.push(['TEMPOH LAPORAN', periodNote]);
  }

  // Sheet 2: Ringkasan Bulanan
  const monthlyMap = new Map<
    string,
    {
      income: number;
      expense: number;
      saving: number;
      husbandExp: number;
      wifeExp: number;
      count: number;
    }
  >();

  sorted.forEach((r) => {
    const mk = getMonthKeyFromISO(r.date);
    const current = monthlyMap.get(mk) || {
      income: 0,
      expense: 0,
      saving: 0,
      husbandExp: 0,
      wifeExp: 0,
      count: 0,
    };
    const amt = Number(r.amount || 0);
    if (r.kind === 'income') current.income += amt;
    if (r.kind === 'expense') {
      current.expense += amt;
      if (r.payer === 'Suami') current.husbandExp += amt;
      else current.wifeExp += amt;
    }
    if (r.kind === 'saving') current.saving += amt;
    current.count += 1;
    monthlyMap.set(mk, current);
  });

  const monthlyHeader = [
    'Bulan (Kod)',
    'Bulan',
    'Pendapatan (RM)',
    'Perbelanjaan (RM)',
    'Simpanan (RM)',
    'Baki Bersih (RM)',
    'Perbelanjaan Suami (RM)',
    'Perbelanjaan Isteri (RM)',
    'Bajet Bulanan (RM)',
    'Bil. Transaksi',
  ];

  const monthlyRows: (string | number)[][] = [monthlyHeader];
  Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([mk, m]) => {
      const budget =
        budgetConfig.monthlyBudgets[mk] ?? budgetConfig.defaultMonthlyBudget ?? 0;
      monthlyRows.push([
        mk,
        formatMonthKeyLabel(mk),
        Number(m.income.toFixed(2)),
        Number(m.expense.toFixed(2)),
        Number(m.saving.toFixed(2)),
        Number((m.income - m.expense - m.saving).toFixed(2)),
        Number(m.husbandExp.toFixed(2)),
        Number(m.wifeExp.toFixed(2)),
        Number(budget.toFixed(2)),
        m.count,
      ]);
    });

  // Sheet 3: Pecahan Kategori & Subkategori (tanpa pengiraan berganda)
  const catMap = new Map<
    string,
    {
      kind: string;
      category: string;
      subcategory: string;
      total: number;
      count: number;
    }
  >();
  sorted.forEach((r) => {
    const sub = r.subcategory?.trim() || 'Umum / Tiada Subkategori';
    const key = `${r.kind}__${r.category}__${sub}`;
    const prev = catMap.get(key) || {
      kind: KIND_LABELS[r.kind],
      category: r.category,
      subcategory: sub,
      total: 0,
      count: 0,
    };
    prev.total += Number(r.amount || 0);
    prev.count += 1;
    catMap.set(key, prev);
  });

  const categoryRows: (string | number)[][] = [
    [
      'Jenis Transaksi',
      'Kategori Utama',
      'Subkategori',
      'Bil. Transaksi',
      'Jumlah (RM)',
    ],
    ...Array.from(catMap.values())
      .sort((a, b) => b.total - a.total)
      .map((c) => [
        c.kind,
        c.category,
        c.subcategory,
        c.count,
        Number(c.total.toFixed(2)),
      ]),
  ];

  const workbook = XLSX.utils.book_new();

  const wsTx = XLSX.utils.aoa_to_sheet(txRows);
  wsTx['!cols'] = [
    { wch: 13 },
    { wch: 15 },
    { wch: 20 },
    { wch: 22 },
    { wch: 30 },
    { wch: 11 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 28 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsTx, 'Laporan Transaksi');

  const wsMonthly = XLSX.utils.aoa_to_sheet(monthlyRows);
  wsMonthly['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsMonthly, 'Ringkasan Bulanan');

  const wsCat = XLSX.utils.aoa_to_sheet(categoryRows);
  wsCat['!cols'] = [
    { wch: 16 },
    { wch: 22 },
    { wch: 24 },
    { wch: 15 },
    { wch: 15 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsCat, 'Pecahan Kategori');

  XLSX.writeFile(workbook, filename);
}
