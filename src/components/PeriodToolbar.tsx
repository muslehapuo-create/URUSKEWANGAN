import React from 'react';
import { Calendar, ChevronLeft, ChevronRight, FolderPlus, RotateCcw, Search, Trash2 } from 'lucide-react';
import type {
  DateRange,
  KindFilter,
  PayerFilter,
  PeriodMode,
} from '../types';
import { MALAY_MONTHS } from '../lib/constants';
import { formatRangeLabel } from '../lib/dateUtils';

interface PeriodToolbarProps {
  period: PeriodMode;
  onPeriodChange: (p: PeriodMode) => void;
  focusDate: string;
  onFocusDateChange: (iso: string) => void;
  onShiftPeriod: (delta: number) => void;
  onResetToday: () => void;
  selectedRange: DateRange;
  onRangeStartChange: (iso: string) => void;
  onRangeEndChange: (iso: string) => void;
  selectedMonth: number; // 0-11
  selectedYear: number;
  availableYears: number[];
  onMonthYearChange: (monthIndex0: number, year: number) => void;
  onResetFullMonth: () => void;
  onRequestClearRange: () => void;
  rangeRecordCount: number;
  payerFilter: PayerFilter;
  onPayerFilterChange: (f: PayerFilter) => void;
  kindFilter: KindFilter;
  onKindFilterChange: (k: KindFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onOpenCategoryManager: () => void;
}

export const PeriodToolbar: React.FC<PeriodToolbarProps> = ({
  period,
  onPeriodChange,
  focusDate,
  onFocusDateChange,
  onShiftPeriod,
  onResetToday,
  selectedRange,
  onRangeStartChange,
  onRangeEndChange,
  selectedMonth,
  selectedYear,
  availableYears,
  onMonthYearChange,
  onResetFullMonth,
  onRequestClearRange,
  rangeRecordCount,
  payerFilter,
  onPayerFilterChange,
  kindFilter,
  onKindFilterChange,
  searchQuery,
  onSearchQueryChange,
  onOpenCategoryManager,
}) => {
  const isInvalidRange = selectedRange.start > selectedRange.end;

  return (
    <section
      aria-label="Kawalan tempoh dan penapis"
      className="bg-white border border-[#dce5e0] rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Row 1: Period tabs + Date navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Segmented Period Tabs */}
        <div
          role="tablist"
          aria-label="Mod paparan"
          className="inline-flex items-center p-1 bg-[#f0f4f1] rounded-xl w-full sm:w-fit"
        >
          {(
            [
              { id: 'day', label: 'Harian' },
              { id: 'week', label: 'Mingguan' },
              { id: 'month', label: 'Bulanan' },
            ] as { id: PeriodMode; label: string }[]
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onPeriodChange(tab.id)}
                className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#173b35] text-white shadow-xs'
                    : 'text-[#5b6b63] hover:text-[#182420]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Date Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-[#d6e0da] rounded-xl bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => onShiftPeriod(-1)}
              aria-label="Tempoh sebelumnya"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#47564f] hover:bg-[#f4f7f5] border-r border-[#e3eae6]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-[#5b6b63] ml-3 pointer-events-none" />
              <input
                type="date"
                aria-label="Tarikh rujukan"
                value={focusDate}
                onChange={(e) => e.target.value && onFocusDateChange(e.target.value)}
                className="min-h-[40px] pl-2 pr-3 py-1.5 text-sm font-medium text-[#182420] bg-transparent focus:outline-none tabular-nums"
              />
            </div>
            <button
              type="button"
              onClick={() => onShiftPeriod(1)}
              aria-label="Tempoh seterusnya"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#47564f] hover:bg-[#f4f7f5] border-l border-[#e3eae6]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onResetToday}
            className="min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            Hari Ini
          </button>

          <span className="text-xs sm:text-sm font-medium text-[#5b6b63] tabular-nums px-1">
            {isInvalidRange ? 'Julat tarikh tidak sah' : formatRangeLabel(selectedRange)}
          </span>
        </div>
      </div>

      {/* Row 2: Monthly & Custom Date Range Panel (visible in Bulanan mode) */}
      {period === 'month' && (
        <div className="pt-4 border-t border-[#e8efeb] space-y-3">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              <div>
                <label
                  htmlFor="month-select"
                  className="block text-xs font-semibold text-[#5b6b63] mb-1"
                >
                  Bulan
                </label>
                <select
                  id="month-select"
                  value={selectedMonth}
                  onChange={(e) =>
                    onMonthYearChange(Number(e.target.value), selectedYear)
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
                >
                  {MALAY_MONTHS.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="year-select"
                  className="block text-xs font-semibold text-[#5b6b63] mb-1"
                >
                  Tahun
                </label>
                <select
                  id="year-select"
                  value={selectedYear}
                  onChange={(e) =>
                    onMonthYearChange(selectedMonth, Number(e.target.value))
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="range-start"
                  className="block text-xs font-semibold text-[#5b6b63] mb-1"
                >
                  Tarikh Mula
                </label>
                <input
                  id="range-start"
                  type="date"
                  value={selectedRange.start}
                  onChange={(e) =>
                    e.target.value && onRangeStartChange(e.target.value)
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
                />
              </div>

              <div>
                <label
                  htmlFor="range-end"
                  className="block text-xs font-semibold text-[#5b6b63] mb-1"
                >
                  Tarikh Akhir
                </label>
                <input
                  id="range-end"
                  type="date"
                  value={selectedRange.end}
                  onChange={(e) =>
                    e.target.value && onRangeEndChange(e.target.value)
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResetFullMonth}
                className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#173b35] bg-white border border-[#d6e0da] hover:bg-[#f4f7f5] rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ikut Bulan Penuh</span>
              </button>

              <button
                type="button"
                onClick={onRequestClearRange}
                disabled={rangeRecordCount === 0 || isInvalidRange}
                className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#b91c1c] bg-red-50/70 border border-red-200 hover:bg-red-100/70 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Kosongkan Rekod Julat Ini ({rangeRecordCount})</span>
              </button>
            </div>
          </div>

          {isInvalidRange ? (
            <p className="text-xs font-medium text-[#b91c1c]">
              Tarikh mula tidak boleh melebihi tarikh akhir. Sila laraskan julat tarikh.
            </p>
          ) : (
            <p className="text-xs text-[#64756d]">
              Semua jumlah, carta, dan senarai transaksi dikira mengikut julat tarikh dipilih. Padam julat hanya memadam rekod dalam tempoh ini.
            </p>
          )}
        </div>
      )}

      {/* Row 3: Payer filter, Kind filter & Search */}
      <div className="pt-3 border-t border-[#e8efeb] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Payer Filter */}
          <div
            role="group"
            aria-label="Tapis pembayar"
            className="inline-flex items-center p-1 bg-[#f0f4f1] rounded-xl"
          >
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'Suami', label: 'Suami' },
                { id: 'Isteri', label: 'Isteri' },
              ] as { id: PayerFilter; label: string }[]
            ).map((btn) => {
              const active = payerFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onPayerFilterChange(btn.id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#173b35] shadow-xs'
                      : 'text-[#5b6b63] hover:text-[#182420]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {/* Kind Filter */}
          <div
            role="group"
            aria-label="Tapis jenis transaksi"
            className="inline-flex items-center p-1 bg-[#f0f4f1] rounded-xl"
          >
            {(
              [
                { id: 'all', label: 'Semua Jenis' },
                { id: 'income', label: 'Pendapatan' },
                { id: 'expense', label: 'Perbelanjaan' },
                { id: 'saving', label: 'Simpanan' },
              ] as { id: KindFilter; label: string }[]
            ).map((btn) => {
              const active = kindFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onKindFilterChange(btn.id)}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#173b35] shadow-xs'
                      : 'text-[#5b6b63] hover:text-[#182420]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Category Management */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={onOpenCategoryManager}
            className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>+ Tambah Kategori</span>
          </button>

          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 text-[#73827a] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Cari keterangan, subkategori, resit..."
              aria-label="Cari transaksi"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-[#f8faf9] border border-[#dce5e0] rounded-xl text-[#182420] placeholder:text-[#8b9991] focus:outline-none focus:bg-white focus:border-[#173b35]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
