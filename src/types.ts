export type TransactionKind = 'income' | 'expense' | 'saving';

export type Payer = 'Suami' | 'Isteri';

export type MoneySource =
  | 'Gaji Suami'
  | 'Gaji Isteri'
  | 'Pendapatan Perniagaan'
  | 'Duit Bersama'
  | 'Simpanan'
  | 'Lain-lain';

export type PeriodMode = 'day' | 'week' | 'month';

export type PayerFilter = 'all' | 'Suami' | 'Isteri';

export type KindFilter = 'all' | TransactionKind;

export type AppSection = 'ringkasan' | 'laporan' | 'transaksi' | 'bajet';

export type AnalysisGroupMode = 'main' | 'sub';

export interface CategoryItem {
  name: string;
  subcategories: string[];
}

export type CategoryConfig = Record<TransactionKind, CategoryItem[]>;

export interface TransactionRecord {
  id: string;
  date: string; // YYYY-MM-DD
  kind: TransactionKind;
  category: string; // Kategori Utama
  subcategory?: string; // Subkategori
  amount: number;
  payer: Payer;
  source: string;
  note: string; // Keterangan transaksi
  // Maklumat tambahan (pilihan)
  extraNote?: string;
  purpose?: string;
  receiptNo?: string;
  otherInfo?: string;
  updatedAt?: string;
}

export interface BudgetConfig {
  defaultMonthlyBudget: number;
  monthlyBudgets: Record<string, number>; // key: YYYY-MM
  updatedAt?: string;
}

export interface DateRange {
  start: string;
  end: string;
}
