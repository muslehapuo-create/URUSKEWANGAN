import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSection,
  BudgetConfig,
  CategoryConfig,
  DateRange,
  KindFilter,
  PayerFilter,
  PeriodMode,
  TransactionKind,
  TransactionRecord,
} from './types';
import { cloneDefaultCategoryConfig } from './lib/constants';
import {
  auth,
  deleteTransactionFromCloud,
  deleteTransactionsBatchFromCloud,
  onAuthStateChanged,
  renameCategoryInTransactionsBatch,
  saveBudgetToCloud,
  saveCategoriesToCloud,
  saveTransactionToCloud,
  signOut,
  subscribeUserFinanceData,
  type User,
} from './lib/firebase';
import {
  formatRangeLabel,
  getFullMonthRange,
  getMonthKeyFromISO,
  getPeriodRange,
  getTodayISO,
  isDateInRange,
  shiftFocusDate,
} from './lib/dateUtils';
import { AuthScreen } from './components/AuthScreen';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { PeriodToolbar } from './components/PeriodToolbar';
import { SummaryCards } from './components/SummaryCards';
import { ChartsSection } from './components/ChartsSection';
import { BudgetPanel } from './components/BudgetPanel';
import { TransactionList } from './components/TransactionList';
import { TransactionModal } from './components/TransactionModal';
import { ClearRangeModal } from './components/ClearRangeModal';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const todayISO = useMemo(() => getTodayISO(), []);
  const initialMonthRange = useMemo(() => {
    const d = new Date(`${todayISO}T12:00:00`);
    return getFullMonthRange(d.getFullYear(), d.getMonth());
  }, [todayISO]);

  // Auth & Cloud State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [records, setRecords] = useState<TransactionRecord[]>([]);
  const [budgetConfig, setBudgetConfig] = useState<BudgetConfig>({
    defaultMonthlyBudget: 0,
    monthlyBudgets: {},
  });
  const [categoryConfig, setCategoryConfig] = useState<CategoryConfig>(() =>
    cloneDefaultCategoryConfig()
  );
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Navigation & Filters
  const [activeSection, setActiveSection] = useState<AppSection>('ringkasan');
  const [period, setPeriod] = useState<PeriodMode>('month');
  const [focusDate, setFocusDate] = useState<string>(todayISO);
  const [customStart, setCustomStart] = useState<string>(initialMonthRange.start);
  const [customEnd, setCustomEnd] = useState<string>(initialMonthRange.end);
  const [payerFilter, setPayerFilter] = useState<PayerFilter>('all');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Notifications
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TransactionRecord | null>(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catManagerKind, setCatManagerKind] = useState<TransactionKind>('expense');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Section refs for smooth scroll navigation
  const ringkasanRef = useRef<HTMLDivElement>(null);
  const laporanRef = useRef<HTMLDivElement>(null);
  const transaksiRef = useRef<HTMLDivElement>(null);
  const bajetRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setRecords([]);
        setBudgetConfig({ defaultMonthlyBudget: 0, monthlyBudgets: {} });
        setCategoryConfig(cloneDefaultCategoryConfig());
        setSyncError(null);
      }
    });
    return () => unsubAuth();
  }, []);

  // Subscribe to Cloud Firestore for authenticated user
  useEffect(() => {
    if (!user) return;
    setDataLoading(true);
    setSyncError(null);

    const unsubData = subscribeUserFinanceData(
      user.uid,
      (txList) => {
        setRecords(txList);
        setDataLoading(false);
        setSyncError(null);
      },
      (budget) => {
        setBudgetConfig(budget);
      },
      (categories) => {
        setCategoryConfig(categories);
      },
      (err) => {
        console.error('Firestore sync error:', err);
        setDataLoading(false);
        const errorCode = (err as Error & { code?: string }).code;
        const errorDetail = errorCode
          ? `Kod: ${errorCode}`
          : err.message;
        setSyncError(
          `Ralat penyegerakan Cloud Firestore (${errorDetail}). Semak peraturan Firestore dan sambungan internet.`
        );
      }
    );

    return () => unsubData();
  }, [user]);

  // Computed Date Range
  const selectedRange: DateRange = useMemo(() => {
    if (period === 'month') {
      return { start: customStart, end: customEnd };
    }
    return getPeriodRange(focusDate, period);
  }, [period, focusDate, customStart, customEnd]);

  const activeDateObj = useMemo(() => {
    const refISO = period === 'month' ? customStart || focusDate : focusDate;
    return new Date(`${refISO}T12:00:00`);
  }, [period, customStart, focusDate]);

  const selectedMonth = activeDateObj.getMonth();
  const selectedYear = activeDateObj.getFullYear();
  const activeMonthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(
    2,
    '0'
  )}`;

  const availableYears = useMemo(() => {
    const currentYr = new Date().getFullYear();
    const yearSet = new Set<number>([
      currentYr - 2,
      currentYr - 1,
      currentYr,
      currentYr + 1,
      selectedYear,
    ]);
    records.forEach((r) => {
      const y = Number(r.date?.slice(0, 4));
      if (!Number.isNaN(y) && y > 2000 && y < 2100) yearSet.add(y);
    });
    return Array.from(yearSet).sort((a, b) => a - b);
  }, [records, selectedYear]);

  // Records inside selected date range
  const rangeRecords = useMemo(() => {
    return records.filter((r) => isDateInRange(r.date, selectedRange));
  }, [records, selectedRange]);

  // Filtered records (Payer + Kind + Search across subcategory & extra details)
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rangeRecords.filter((r) => {
      if (payerFilter !== 'all' && r.payer !== payerFilter) return false;
      if (kindFilter !== 'all' && r.kind !== kindFilter) return false;
      if (q) {
        const hay = `${r.note} ${r.category} ${r.subcategory || ''} ${
          r.source
        } ${r.payer} ${r.date} ${r.purpose || ''} ${r.receiptNo || ''} ${
          r.extraNote || ''
        } ${r.otherInfo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rangeRecords, payerFilter, kindFilter, searchQuery]);

  // Monthly expense for budget panel
  const budgetComparisonExpense = useMemo(() => {
    if (period === 'month') {
      return rangeRecords
        .filter((r) => r.kind === 'expense')
        .reduce((sum, r) => sum + Number(r.amount || 0), 0);
    }
    const fullMonth = getFullMonthRange(selectedYear, selectedMonth);
    return records
      .filter((r) => r.kind === 'expense' && isDateInRange(r.date, fullMonth))
      .reduce((sum, r) => sum + Number(r.amount || 0), 0);
  }, [period, rangeRecords, records, selectedYear, selectedMonth]);

  // Navigation & Date Handlers
  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    const refMap: Record<AppSection, React.RefObject<HTMLDivElement | null>> = {
      ringkasan: ringkasanRef,
      laporan: laporanRef,
      transaksi: transaksiRef,
      bajet: bajetRef,
    };
    refMap[section]?.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handlePeriodChange = (newPeriod: PeriodMode) => {
    setPeriod(newPeriod);
    if (newPeriod === 'month') {
      const d = new Date(`${focusDate}T12:00:00`);
      const full = getFullMonthRange(d.getFullYear(), d.getMonth());
      setCustomStart(full.start);
      setCustomEnd(full.end);
    }
  };

  const handleFocusDateChange = (iso: string) => {
    setFocusDate(iso);
    if (period === 'month') {
      const d = new Date(`${iso}T12:00:00`);
      const full = getFullMonthRange(d.getFullYear(), d.getMonth());
      setCustomStart(full.start);
      setCustomEnd(full.end);
    }
  };

  const handleShiftPeriod = (delta: number) => {
    const shifted = shiftFocusDate(focusDate, period, delta);
    handleFocusDateChange(shifted);
  };

  const handleResetToday = () => {
    handleFocusDateChange(getTodayISO());
  };

  const handleMonthYearChange = (monthIdx0: number, year: number) => {
    const full = getFullMonthRange(year, monthIdx0);
    setFocusDate(full.start);
    setCustomStart(full.start);
    setCustomEnd(full.end);
  };

  const handleResetFullMonth = () => {
    const full = getFullMonthRange(selectedYear, selectedMonth);
    setCustomStart(full.start);
    setCustomEnd(full.end);
    setFocusDate(full.start);
  };

  const handleSelectMonthFromSummary = (monthKey: string) => {
    const [yStr, mStr] = monthKey.split('-');
    const y = Number(yStr);
    const mIdx = Number(mStr) - 1;
    if (!Number.isNaN(y) && !Number.isNaN(mIdx)) {
      setPeriod('month');
      handleMonthYearChange(mIdx, y);
      ringkasanRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  // Transaction & Budget Handlers
  const handleSaveTransaction = async (record: TransactionRecord) => {
    if (!user) return;
    await saveTransactionToCloud(user.uid, record);
    setFocusDate(record.date);
    if (period === 'month' && !isDateInRange(record.date, selectedRange)) {
      const d = new Date(`${record.date}T12:00:00`);
      const full = getFullMonthRange(d.getFullYear(), d.getMonth());
      setCustomStart(full.start);
      setCustomEnd(full.end);
    }
    showToast(
      editingRecord
        ? 'Rekod berjaya dikemaskini.'
        : 'Rekod baharu berjaya disimpan.'
    );
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!user) return;
    await deleteTransactionFromCloud(user.uid, id);
    showToast('Rekod transaksi telah dipadam.');
  };

  const handleClearRange = async (ids: string[]) => {
    if (!user) return;
    await deleteTransactionsBatchFromCloud(user.uid, ids);
    showToast(`${ids.length} rekod dalam julat tarikh dipilih telah dipadam.`);
  };

  const handleSaveBudget = async (
    monthKey: string,
    amount: number,
    applyAsDefault: boolean
  ) => {
    if (!user) return;
    const nextConfig: BudgetConfig = {
      defaultMonthlyBudget: applyAsDefault
        ? amount
        : budgetConfig.defaultMonthlyBudget,
      monthlyBudgets: {
        ...budgetConfig.monthlyBudgets,
        [monthKey]: amount,
      },
    };
    setBudgetConfig(nextConfig);
    await saveBudgetToCloud(user.uid, nextConfig);
    showToast('Tetapan bajet bulanan telah disimpan.');
  };

  // Category & Subcategory Handlers
  const openCategoryManager = (kind: TransactionKind = 'expense') => {
    setCatManagerKind(kind);
    setCatManagerOpen(true);
  };

  const handleAddMainCategory = async (kind: TransactionKind, name: string) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: [...categoryConfig[kind], { name, subcategories: [] }],
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    showToast(`Kategori "${name}" telah ditambah.`);
  };

  const handleRenameMainCategory = async (
    kind: TransactionKind,
    oldName: string,
    newName: string
  ) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: categoryConfig[kind].map((c) =>
        c.name === oldName ? { ...c, name: newName } : c
      ),
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    const updatedCount = await renameCategoryInTransactionsBatch(
      user.uid,
      kind,
      records,
      oldName,
      newName
    );
    showToast(
      updatedCount > 0
        ? `Kategori ditukar ke "${newName}" (${updatedCount} rekod dikemaskini).`
        : `Kategori ditukar ke "${newName}".`
    );
  };

  const handleDeleteMainCategory = async (
    kind: TransactionKind,
    name: string
  ) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: categoryConfig[kind].filter((c) => c.name !== name),
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    showToast(`Kategori "${name}" telah dipadam.`);
  };

  const handleAddSubcategory = async (
    kind: TransactionKind,
    mainCategory: string,
    subName: string
  ) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: categoryConfig[kind].map((c) =>
        c.name === mainCategory
          ? { ...c, subcategories: [...c.subcategories, subName] }
          : c
      ),
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    showToast(`Subkategori "${subName}" telah ditambah.`);
  };

  const handleRenameSubcategory = async (
    kind: TransactionKind,
    mainCategory: string,
    oldSub: string,
    newSub: string
  ) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: categoryConfig[kind].map((c) =>
        c.name === mainCategory
          ? {
              ...c,
              subcategories: c.subcategories.map((s) =>
                s === oldSub ? newSub : s
              ),
            }
          : c
      ),
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    const updatedCount = await renameCategoryInTransactionsBatch(
      user.uid,
      kind,
      records,
      mainCategory,
      mainCategory,
      oldSub,
      newSub
    );
    showToast(
      updatedCount > 0
        ? `Subkategori ditukar ke "${newSub}" (${updatedCount} rekod dikemaskini).`
        : `Subkategori ditukar ke "${newSub}".`
    );
  };

  const handleDeleteSubcategory = async (
    kind: TransactionKind,
    mainCategory: string,
    subName: string
  ) => {
    if (!user) return;
    const next: CategoryConfig = {
      ...categoryConfig,
      [kind]: categoryConfig[kind].map((c) =>
        c.name === mainCategory
          ? {
              ...c,
              subcategories: c.subcategories.filter((s) => s !== subName),
            }
          : c
      ),
    };
    setCategoryConfig(next);
    await saveCategoriesToCloud(user.uid, next);
    showToast(`Subkategori "${subName}" telah dipadam.`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-6">
        <div className="text-sm font-medium text-[#5b6b63]">
          Memuatkan MyExpense Tracker...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen />
        <OfflineIndicator />
      </>
    );
  }

  const periodLabel =
    selectedRange.start <= selectedRange.end
      ? formatRangeLabel(selectedRange)
      : 'Julat tidak sah';

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#182420] pb-24 md:pb-12">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onAddTransaction={() => {
          setEditingRecord(null);
          setTxModalOpen(true);
        }}
        onLogout={() => signOut(auth)}
        userEmail={user.email}
        syncError={syncError}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 space-y-5">
        <PeriodToolbar
          period={period}
          onPeriodChange={handlePeriodChange}
          focusDate={focusDate}
          onFocusDateChange={handleFocusDateChange}
          onShiftPeriod={handleShiftPeriod}
          onResetToday={handleResetToday}
          selectedRange={selectedRange}
          onRangeStartChange={setCustomStart}
          onRangeEndChange={setCustomEnd}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          availableYears={availableYears}
          onMonthYearChange={handleMonthYearChange}
          onResetFullMonth={handleResetFullMonth}
          onRequestClearRange={() => setClearModalOpen(true)}
          rangeRecordCount={rangeRecords.length}
          payerFilter={payerFilter}
          onPayerFilterChange={setPayerFilter}
          kindFilter={kindFilter}
          onKindFilterChange={setKindFilter}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onOpenCategoryManager={() => openCategoryManager('expense')}
        />

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 bg-white border border-[#dce5e0] rounded-2xl p-5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div ref={ringkasanRef} className="scroll-mt-20">
              <SummaryCards
                filteredRecords={filteredRecords}
                rangeRecords={rangeRecords}
                payerFilter={payerFilter}
                periodLabel={periodLabel}
              />
            </div>

            <div ref={bajetRef} className="scroll-mt-20">
              <BudgetPanel
                monthKey={getMonthKeyFromISO(
                  period === 'month' ? customStart || focusDate : focusDate
                )}
                monthExpense={budgetComparisonExpense}
                budgetConfig={budgetConfig}
                onSaveBudget={handleSaveBudget}
              />
            </div>

            <div ref={laporanRef} className="scroll-mt-20">
              <ChartsSection
                filteredRecords={filteredRecords}
                allRecords={records}
                selectedRange={selectedRange}
                activeMonthKey={activeMonthKey}
                onSelectMonthFromSummary={handleSelectMonthFromSummary}
                onOpenCategoryManager={() => openCategoryManager('expense')}
              />
            </div>

            <div ref={transaksiRef} className="scroll-mt-20">
              <TransactionList
                records={filteredRecords}
                allRecords={records}
                budgetConfig={budgetConfig}
                periodLabel={periodLabel}
                onEdit={(rec) => {
                  setEditingRecord(rec);
                  setTxModalOpen(true);
                }}
                onDelete={handleDeleteTransaction}
                onAddNew={() => {
                  setEditingRecord(null);
                  setTxModalOpen(true);
                }}
              />
            </div>
          </>
        )}
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-4 text-center text-xs text-[#64756d]">
        MyExpense Tracker · Rekod kewangan keluarga disegerakkan dengan Cloud Firestore.
      </footer>

      <MobileNav
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onAddTransaction={() => {
          setEditingRecord(null);
          setTxModalOpen(true);
        }}
      />

      <TransactionModal
        isOpen={txModalOpen}
        editingRecord={editingRecord}
        defaultDate={
          period === 'month' && !isDateInRange(focusDate, selectedRange)
            ? selectedRange.start
            : focusDate
        }
        categoryConfig={categoryConfig}
        onOpenCategoryManager={(k) => openCategoryManager(k)}
        onClose={() => {
          setTxModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={handleSaveTransaction}
      />

      <CategoryManagerModal
        isOpen={catManagerOpen}
        initialKind={catManagerKind}
        categoryConfig={categoryConfig}
        allRecords={records}
        onClose={() => setCatManagerOpen(false)}
        onAddMainCategory={handleAddMainCategory}
        onRenameMainCategory={handleRenameMainCategory}
        onDeleteMainCategory={handleDeleteMainCategory}
        onAddSubcategory={handleAddSubcategory}
        onRenameSubcategory={handleRenameSubcategory}
        onDeleteSubcategory={handleDeleteSubcategory}
      />

      <ClearRangeModal
        isOpen={clearModalOpen}
        range={selectedRange}
        targetRecords={rangeRecords}
        budgetConfig={budgetConfig}
        onClose={() => setClearModalOpen(false)}
        onConfirmClear={handleClearRange}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed top-16 right-4 z-50 bg-[#173b35] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
