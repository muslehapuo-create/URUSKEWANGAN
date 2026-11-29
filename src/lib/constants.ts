import type {
  CategoryConfig,
  MoneySource,
  Payer,
  TransactionKind,
} from '../types';

export const DEFAULT_CATEGORY_CONFIG: CategoryConfig = {
  expense: [
    {
      name: 'Makanan',
      subcategories: [
        'Sarapan / Makan Tengah Hari',
        'Makan Malam',
        'Kafe & Minuman',
      ],
    },
    {
      name: 'Barang dapur',
      subcategories: ['Barangan Basah', 'Barangan Kering', 'Pasaraya'],
    },
    {
      name: 'Bil & utiliti',
      subcategories: ['Elektrik', 'Air', 'Internet / Telefon'],
    },
    {
      name: 'Petrol / Tol',
      subcategories: ['Petrol', 'Tol', 'Parkir'],
    },
    {
      name: 'Kenderaan',
      subcategories: [
        'Servis Kenderaan',
        'Tayar / Baik Pulih',
        'Insurans & Cukai Jalan',
      ],
    },
    {
      name: 'Anak-anak',
      subcategories: ['Susu & Lampin', 'Penjagaan / Taska', 'Keperluan Anak'],
    },
    {
      name: 'Pendidikan',
      subcategories: ['Yuran', 'Buku & Alat Tulis', 'Kelas Tambahan'],
    },
    {
      name: 'Kesihatan',
      subcategories: ['Klinik / Hospital', 'Ubat / Farmasi', 'Takaful Perubatan'],
    },
    {
      name: 'Komitmen / Hutang',
      subcategories: [
        'Ansuran Kereta',
        'Servis Kereta',
        'Pinjaman Peribadi / Kad Kredit',
      ],
    },
    {
      name: 'Rumah',
      subcategories: [
        'Sewa / Pinjaman Rumah',
        'Penyelenggaraan',
        'Kelengkapan Rumah',
      ],
    },
    {
      name: 'Pakaian',
      subcategories: ['Pakaian Harian', 'Kasut & Aksesori'],
    },
    {
      name: 'Hiburan',
      subcategories: ['Percutian', 'Riadah Keluarga', 'Langganan Digital'],
    },
    {
      name: 'Sedekah / Sumbangan',
      subcategories: ['Sedekah', 'Zakat', 'Hadiah / Keluarga'],
    },
    {
      name: 'Lain-lain',
      subcategories: [],
    },
  ],
  income: [
    {
      name: 'Gaji',
      subcategories: ['Gaji Bulanan', 'Kerja Lebih Masa (OT)'],
    },
    {
      name: 'Pendapatan pasangan',
      subcategories: ['Gaji Pasangan', 'Pendapatan Tambahan'],
    },
    {
      name: 'Elaun',
      subcategories: ['Elaun Tetap', 'Tuntutan Kerja'],
    },
    {
      name: 'Bonus',
      subcategories: ['Bonus Tahunan', 'Insentif'],
    },
    {
      name: 'Pendapatan sampingan',
      subcategories: ['Perniagaan', 'Projek Bebas', 'Dividen / Hibah'],
    },
    {
      name: 'Lain-lain',
      subcategories: [],
    },
  ],
  saving: [
    {
      name: 'Simpanan sendiri',
      subcategories: ['Tabung Haji', 'ASB / Amanah Saham', 'Akaun Simpanan'],
    },
    {
      name: 'Simpanan anak',
      subcategories: ['SSPN', 'Tabung Pendidikan Anak'],
    },
    {
      name: 'Tabung kecemasan',
      subcategories: ['Dana Kecemasan'],
    },
    {
      name: 'Pelaburan',
      subcategories: ['Emas', 'Saham / Unit Amanah', 'Pelaburan Lain'],
    },
    {
      name: 'Lain-lain',
      subcategories: [],
    },
  ],
};

export const CATEGORIES: Record<TransactionKind, string[]> = {
  expense: DEFAULT_CATEGORY_CONFIG.expense.map((c) => c.name),
  income: DEFAULT_CATEGORY_CONFIG.income.map((c) => c.name),
  saving: DEFAULT_CATEGORY_CONFIG.saving.map((c) => c.name),
};

export function cloneDefaultCategoryConfig(): CategoryConfig {
  return {
    expense: DEFAULT_CATEGORY_CONFIG.expense.map((c) => ({
      name: c.name,
      subcategories: [...c.subcategories],
    })),
    income: DEFAULT_CATEGORY_CONFIG.income.map((c) => ({
      name: c.name,
      subcategories: [...c.subcategories],
    })),
    saving: DEFAULT_CATEGORY_CONFIG.saving.map((c) => ({
      name: c.name,
      subcategories: [...c.subcategories],
    })),
  };
}

export const MONEY_SOURCES: MoneySource[] = [
  'Gaji Suami',
  'Gaji Isteri',
  'Pendapatan Perniagaan',
  'Duit Bersama',
  'Simpanan',
  'Lain-lain',
];

export const PAYERS: Payer[] = ['Suami', 'Isteri'];

export const KIND_LABELS: Record<TransactionKind, string> = {
  income: 'Pendapatan',
  expense: 'Perbelanjaan',
  saving: 'Simpanan',
};

export const KIND_SHORT_LABELS: Record<TransactionKind, string> = {
  income: 'Masuk',
  expense: 'Keluar',
  saving: 'Simpanan',
};

export const MALAY_MONTHS = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

export const MALAY_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

export const CATEGORY_PALETTE = [
  '#173b35',
  '#2d6a4f',
  '#40916c',
  '#0e7490',
  '#2563eb',
  '#d97706',
  '#be185d',
  '#7c3aed',
  '#b91c1c',
  '#64748b',
];

export function normalizeMoneySource(raw?: string): string {
  if (!raw) return 'Gaji Suami';
  const trimmed = raw.trim();
  const matched = MONEY_SOURCES.find(
    (s) => s.toLowerCase() === trimmed.toLowerCase()
  );
  return matched || trimmed;
}

export function normalizePayer(raw?: string): Payer {
  if (raw && raw.trim().toLowerCase() === 'isteri') return 'Isteri';
  return 'Suami';
}
