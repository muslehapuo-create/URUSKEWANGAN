import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Scale,
  User,
} from 'lucide-react';
import type { PayerFilter, TransactionRecord } from '../types';
import { formatRM } from '../lib/dateUtils';

interface SummaryCardsProps {
  filteredRecords: TransactionRecord[];
  rangeRecords: TransactionRecord[];
  payerFilter: PayerFilter;
  periodLabel: string;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  filteredRecords,
  rangeRecords,
  payerFilter,
  periodLabel,
}) => {
  const sumKind = (list: TransactionRecord[], kind: TransactionRecord['kind']) =>
    list
      .filter((r) => r.kind === kind)
      .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const countKind = (list: TransactionRecord[], kind: TransactionRecord['kind']) =>
    list.filter((r) => r.kind === kind).length;

  const totalIncome = sumKind(filteredRecords, 'income');
  const totalExpense = sumKind(filteredRecords, 'expense');
  const totalSaving = sumKind(filteredRecords, 'saving');
  const currentBalance = totalIncome - totalExpense - totalSaving;

  const savingRate =
    totalIncome > 0 ? Math.round((totalSaving / totalIncome) * 100) : 0;

  // Spouse comparison always uses rangeRecords (unfiltered by payer) so user can always compare Suami vs Isteri
  const husbandExpense = rangeRecords
    .filter((r) => r.kind === 'expense' && r.payer === 'Suami')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const wifeExpense = rangeRecords
    .filter((r) => r.kind === 'expense' && r.payer === 'Isteri')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const husbandIncome = rangeRecords
    .filter((r) => r.kind === 'income' && r.payer === 'Suami')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const wifeIncome = rangeRecords
    .filter((r) => r.kind === 'income' && r.payer === 'Isteri')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const combinedSpouseExpense = husbandExpense + wifeExpense;
  const husbandPct =
    combinedSpouseExpense > 0
      ? Math.round((husbandExpense / combinedSpouseExpense) * 100)
      : 0;
  const wifePct =
    combinedSpouseExpense > 0 ? 100 - husbandPct : 0;

  return (
    <div className="space-y-4">
      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* Income */}
        <div className="bg-white border border-[#dce5e0] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5b6b63]">
              Jumlah Pendapatan
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl font-bold text-emerald-700 tabular-nums tracking-tight">
            {formatRM(totalIncome)}
          </div>
          <div className="mt-2 text-xs text-[#64756d] tabular-nums">
            {countKind(filteredRecords, 'income')} rekod masuk
            {payerFilter !== 'all' ? ` · ${payerFilter}` : ''}
          </div>
        </div>

        {/* Expense */}
        <div className="bg-white border border-[#dce5e0] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5b6b63]">
              Jumlah Perbelanjaan
            </span>
            <span className="w-8 h-8 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl font-bold text-red-700 tabular-nums tracking-tight">
            {formatRM(totalExpense)}
          </div>
          <div className="mt-2 text-xs text-[#64756d] tabular-nums">
            {countKind(filteredRecords, 'expense')} rekod keluar
            {payerFilter !== 'all' ? ` · ${payerFilter}` : ''}
          </div>
        </div>

        {/* Saving */}
        <div className="bg-white border border-[#dce5e0] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5b6b63]">
              Jumlah Simpanan
            </span>
            <span className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
              <PiggyBank className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl font-bold text-cyan-800 tabular-nums tracking-tight">
            {formatRM(totalSaving)}
          </div>
          <div className="mt-2 text-xs text-[#64756d] tabular-nums">
            {countKind(filteredRecords, 'saving')} rekod
            {totalIncome > 0 ? ` · ${savingRate}% daripada pendapatan` : ''}
          </div>
        </div>

        {/* Current Balance */}
        <div className="bg-white border border-[#dce5e0] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5b6b63]">
              Baki Semasa
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#eef5f1] text-[#173b35] flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
          </div>
          <div
            className={`mt-3 font-display text-2xl font-bold tabular-nums tracking-tight ${
              currentBalance >= 0 ? 'text-[#182420]' : 'text-red-700'
            }`}
          >
            {formatRM(currentBalance)}
          </div>
          <div className="mt-2 text-xs text-[#64756d]">
            {currentBalance >= 0
              ? 'Pendapatan − Belanja − Simpanan'
              : 'Perbelanjaan & simpanan melebihi pendapatan'}
          </div>
        </div>
      </div>

      {/* Spouse Comparison Card */}
      <section className="bg-white border border-[#dce5e0] rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <h2 className="font-display text-base font-bold text-[#182420]">
            Perbandingan Perbelanjaan Suami & Isteri
          </h2>
          <span className="text-xs text-[#64756d] tabular-nums">
            Tempoh: {periodLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Suami */}
          <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[#f7fafd] border border-[#dce8f5]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#182420]">Suami</div>
                <div className="text-xs text-[#5b6b63] tabular-nums">
                  Pendapatan {formatRM(husbandIncome)} · {husbandPct}% belanja
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-lg font-bold text-blue-700 tabular-nums">
                {formatRM(husbandExpense)}
              </div>
              <div className="text-[11px] text-[#64756d]">Jumlah dibayar</div>
            </div>
          </div>

          {/* Isteri */}
          <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[#fdf7fa] border border-[#f5dce9]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#182420]">Isteri</div>
                <div className="text-xs text-[#5b6b63] tabular-nums">
                  Pendapatan {formatRM(wifeIncome)} · {wifePct}% belanja
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-lg font-bold text-pink-700 tabular-nums">
                {formatRM(wifeExpense)}
              </div>
              <div className="text-[11px] text-[#64756d]">Jumlah dibayar</div>
            </div>
          </div>
        </div>

        {/* Comparison Progress Bar */}
        <div className="mt-4">
          <div className="h-2.5 w-full rounded-full bg-[#edf2ef] overflow-hidden flex">
            {combinedSpouseExpense > 0 ? (
              <>
                <div
                  style={{ width: `${husbandPct}%` }}
                  className="h-full bg-blue-600 transition-all duration-300"
                  title={`Suami: ${husbandPct}%`}
                />
                <div
                  style={{ width: `${wifePct}%` }}
                  className="h-full bg-pink-600 transition-all duration-300"
                  title={`Isteri: ${wifePct}%`}
                />
              </>
            ) : (
              <div className="w-full h-full bg-[#e4ebe7]" />
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-[#64756d] tabular-nums">
            <span>Suami ({husbandPct}%)</span>
            <span>Jumlah gabungan: {formatRM(combinedSpouseExpense)}</span>
            <span>Isteri ({wifePct}%)</span>
          </div>
        </div>
      </section>
    </div>
  );
};
