import React, { useMemo, useState } from 'react';
import { FolderPlus } from 'lucide-react';
import type {
  AnalysisGroupMode,
  DateRange,
  TransactionRecord,
} from '../types';
import { CATEGORY_PALETTE } from '../lib/constants';
import {
  formatDateMalay,
  formatMonthKeyLabel,
  formatRM,
  getMonthKeyFromISO,
} from '../lib/dateUtils';

interface ChartsSectionProps {
  filteredRecords: TransactionRecord[];
  allRecords: TransactionRecord[];
  selectedRange: DateRange;
  activeMonthKey: string;
  onSelectMonthFromSummary?: (monthKey: string) => void;
  onOpenCategoryManager?: () => void;
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  filteredRecords,
  allRecords,
  selectedRange,
  activeMonthKey,
  onSelectMonthFromSummary,
  onOpenCategoryManager,
}) => {
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<AnalysisGroupMode>('main');

  // 1. Hierarchical Category & Subcategory Breakdown (strictly single-counted against grandTotal)
  const categoryStats = useMemo(() => {
    const expenseRows = filteredRecords.filter((r) => r.kind === 'expense');
    let grandTotal = 0;

    // Main category map -> nested subcategories
    const mainMap = new Map<
      string,
      {
        total: number;
        count: number;
        subs: Map<string, { total: number; count: number }>;
      }
    >();

    // Flat subcategory map
    const flatSubMap = new Map<
      string,
      {
        mainCategory: string;
        subcategory: string;
        total: number;
        count: number;
      }
    >();

    expenseRows.forEach((r) => {
      const amt = Number(r.amount || 0);
      grandTotal += amt;

      const mainName = r.category || 'Lain-lain';
      const subName = (r.subcategory || '').trim();
      // Older/current records may have the specific expense detail in the
      // transaction description instead of the optional subcategory field.
      const transactionDetail = [
        r.note,
        r.purpose,
        r.extraNote,
        r.otherInfo,
      ].find((value) => typeof value === 'string' && value.trim());
      const detailName = transactionDetail
        ? `Butiran: ${transactionDetail.trim()}`
        : '';

      // Populate mainMap
      const mainEntry = mainMap.get(mainName) || {
        total: 0,
        count: 0,
        subs: new Map<string, { total: number; count: number }>(),
      };
      mainEntry.total += amt;
      mainEntry.count += 1;

      const subKeyForMain =
        subName || detailName || 'Umum / Tiada Subkategori';
      const subEntry = mainEntry.subs.get(subKeyForMain) || {
        total: 0,
        count: 0,
      };
      subEntry.total += amt;
      subEntry.count += 1;
      mainEntry.subs.set(subKeyForMain, subEntry);
      mainMap.set(mainName, mainEntry);

      // Populate flatSubMap
      const flatKey = `${mainName}__${subKeyForMain}`;
      const flatEntry = flatSubMap.get(flatKey) || {
        mainCategory: mainName,
        subcategory: subKeyForMain,
        total: 0,
        count: 0,
      };
      flatEntry.total += amt;
      flatEntry.count += 1;
      flatSubMap.set(flatKey, flatEntry);
    });

    const mainItems = Array.from(mainMap.entries())
      .map(([category, info], idx) => {
        const subItems = Array.from(info.subs.entries())
          .map(([subName, subInfo]) => ({
            name: subName,
            total: subInfo.total,
            count: subInfo.count,
            pctOfMain: info.total > 0 ? (subInfo.total / info.total) * 100 : 0,
          }))
          .sort((a, b) => b.total - a.total);

        const hasNamedSubcategories = subItems.some(
          (s) => s.name !== 'Umum / Tiada Subkategori'
        );

        return {
          category,
          total: info.total,
          count: info.count,
          pct: grandTotal > 0 ? (info.total / grandTotal) * 100 : 0,
          color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
          subItems,
          hasNamedSubcategories,
        };
      })
      .sort((a, b) => b.total - a.total);

    const flatSubItems = Array.from(flatSubMap.values())
      .map((item, idx) => ({
        ...item,
        label:
          item.subcategory === 'Umum / Tiada Subkategori'
            ? `${item.mainCategory} (Umum)`
            : item.subcategory,
        pct: grandTotal > 0 ? (item.total / grandTotal) * 100 : 0,
        color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
      }))
      .sort((a, b) => b.total - a.total);

    return { mainItems, flatSubItems, grandTotal };
  }, [filteredRecords]);

  // 2. Cashflow timeline buckets
  const flowBuckets = useMemo(() => {
    const startMs = new Date(`${selectedRange.start}T12:00:00`).getTime();
    const endMs = new Date(`${selectedRange.end}T12:00:00`).getTime();
    const daySpan = Math.max(
      1,
      Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1
    );
    const groupByMonth = daySpan > 35;

    const map = new Map<
      string,
      {
        key: string;
        label: string;
        income: number;
        expense: number;
        saving: number;
      }
    >();

    if (
      !groupByMonth &&
      daySpan <= 31 &&
      selectedRange.start <= selectedRange.end
    ) {
      for (let i = 0; i < daySpan; i++) {
        const d = new Date(startMs + i * 86400000);
        const offsetMs = d.getTimezoneOffset() * 60000;
        const iso = new Date(d.getTime() - offsetMs).toISOString().slice(0, 10);
        map.set(iso, {
          key: iso,
          label: iso.slice(8, 10),
          income: 0,
          expense: 0,
          saving: 0,
        });
      }
    }

    filteredRecords.forEach((r) => {
      const bucketKey = groupByMonth ? getMonthKeyFromISO(r.date) : r.date;
      const existing = map.get(bucketKey) || {
        key: bucketKey,
        label: groupByMonth
          ? formatMonthKeyLabel(bucketKey).slice(0, 3)
          : bucketKey.slice(8, 10),
        income: 0,
        expense: 0,
        saving: 0,
      };
      const amt = Number(r.amount || 0);
      if (r.kind === 'income') existing.income += amt;
      if (r.kind === 'expense') existing.expense += amt;
      if (r.kind === 'saving') existing.saving += amt;
      map.set(bucketKey, existing);
    });

    const list = Array.from(map.values()).sort((a, b) =>
      a.key.localeCompare(b.key)
    );
    const maxVal = list.reduce(
      (m, b) => Math.max(m, b.income, b.expense, b.saving),
      0
    );

    return { list, maxVal: maxVal || 1, groupByMonth };
  }, [filteredRecords, selectedRange]);

  // 3. Monthly summary across all records
  const monthlySummary = useMemo(() => {
    const map = new Map<
      string,
      {
        monthKey: string;
        income: number;
        expense: number;
        saving: number;
        husbandExp: number;
        wifeExp: number;
        count: number;
      }
    >();

    allRecords.forEach((r) => {
      const mk = getMonthKeyFromISO(r.date);
      const curr = map.get(mk) || {
        monthKey: mk,
        income: 0,
        expense: 0,
        saving: 0,
        husbandExp: 0,
        wifeExp: 0,
        count: 0,
      };
      const amt = Number(r.amount || 0);
      if (r.kind === 'income') curr.income += amt;
      if (r.kind === 'expense') {
        curr.expense += amt;
        if (r.payer === 'Suami') curr.husbandExp += amt;
        else curr.wifeExp += amt;
      }
      if (r.kind === 'saving') curr.saving += amt;
      curr.count += 1;
      map.set(mk, curr);
    });

    return Array.from(map.values()).sort((a, b) =>
      b.monthKey.localeCompare(a.monthKey)
    );
  }, [allRecords]);

  // Donut SVG geometry (reflects current analysisMode without double counting)
  const activeDonutSource =
    analysisMode === 'main'
      ? categoryStats.mainItems.map((i) => ({
          id: i.category,
          label: i.category,
          pct: i.pct,
          color: i.color,
        }))
      : categoryStats.flatSubItems.map((i) => ({
          id: `${i.mainCategory}__${i.subcategory}`,
          label: i.label,
          pct: i.pct,
          color: i.color,
        }));

  const donutSegments = useMemo(() => {
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return activeDonutSource.slice(0, 7).map((item) => {
      const length = (item.pct / 100) * circumference;
      const seg = {
        ...item,
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
      offset += length;
      return seg;
    });
  }, [activeDonutSource]);

  const activeBucketData = hoveredBucket
    ? flowBuckets.list.find((b) => b.key === hoveredBucket)
    : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Cashflow Chart */}
        <section className="lg:col-span-7 bg-white border border-[#dce5e0] rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#182420]">
                  Ringkasan Aliran Kewangan
                </h2>
                <p className="text-xs text-[#64756d]">
                  Perbandingan pendapatan, perbelanjaan dan simpanan dalam tempoh dipilih
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-medium text-[#47564f]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                  Pendapatan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-red-600" />
                  Belanja
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-cyan-700" />
                  Simpanan
                </span>
              </div>
            </div>

            {filteredRecords.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-sm text-[#64756d] border border-dashed border-[#dce5e0] rounded-xl">
                Tiada data aliran kewangan untuk tempoh ini.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#f7faf8] border border-[#e6eeea] flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  {activeBucketData ? (
                    <>
                      <span className="font-semibold text-[#182420]">
                        {flowBuckets.groupByMonth
                          ? formatMonthKeyLabel(activeBucketData.key)
                          : formatDateMalay(activeBucketData.key, true)}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-emerald-700 font-semibold">
                          Masuk: {formatRM(activeBucketData.income)}
                        </span>
                        <span className="text-red-700 font-semibold">
                          Belanja: {formatRM(activeBucketData.expense)}
                        </span>
                        <span className="text-cyan-800 font-semibold">
                          Simpan: {formatRM(activeBucketData.saving)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="text-[#64756d]">
                      Sentuh atau halakan tetikus pada bar untuk melihat angka terperinci.
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto pb-1">
                  <div
                    className="h-52 flex items-end gap-1.5 pt-4"
                    style={{
                      minWidth:
                        flowBuckets.list.length > 14
                          ? `${flowBuckets.list.length * 28}px`
                          : '100%',
                    }}
                  >
                    {flowBuckets.list.map((bucket) => {
                      const incH = Math.round(
                        (bucket.income / flowBuckets.maxVal) * 100
                      );
                      const expH = Math.round(
                        (bucket.expense / flowBuckets.maxVal) * 100
                      );
                      const savH = Math.round(
                        (bucket.saving / flowBuckets.maxVal) * 100
                      );
                      const isHovered = hoveredBucket === bucket.key;

                      return (
                        <button
                          key={bucket.key}
                          type="button"
                          onMouseEnter={() => setHoveredBucket(bucket.key)}
                          onFocus={() => setHoveredBucket(bucket.key)}
                          onClick={() => setHoveredBucket(bucket.key)}
                          className={`flex-1 min-w-[18px] h-full flex flex-col justify-end items-center group rounded-lg px-0.5 transition-colors ${
                            isHovered ? 'bg-[#eef5f1]' : 'hover:bg-[#f6faf7]'
                          }`}
                        >
                          <div className="w-full flex-1 flex items-end justify-center gap-[2px] pb-1.5">
                            <div
                              style={{
                                height:
                                  bucket.income > 0
                                    ? `${Math.max(6, incH)}%`
                                    : '0%',
                              }}
                              className="w-1.5 sm:w-2 rounded-t-sm bg-emerald-600 transition-all"
                            />
                            <div
                              style={{
                                height:
                                  bucket.expense > 0
                                    ? `${Math.max(6, expH)}%`
                                    : '0%',
                              }}
                              className="w-1.5 sm:w-2 rounded-t-sm bg-red-600 transition-all"
                            />
                            <div
                              style={{
                                height:
                                  bucket.saving > 0
                                    ? `${Math.max(6, savH)}%`
                                    : '0%',
                              }}
                              className="w-1.5 sm:w-2 rounded-t-sm bg-cyan-700 transition-all"
                            />
                          </div>
                          <span className="text-[10px] font-medium text-[#64756d] tabular-nums pb-1">
                            {bucket.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Category & Subcategory Breakdown + Donut */}
        <section className="lg:col-span-5 bg-white border border-[#dce5e0] rounded-2xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#182420]">
                Analisis Kategori & Subkategori
              </h2>
              <p className="text-xs text-[#64756d] tabular-nums">
                Jumlah keseluruhan: {formatRM(categoryStats.grandTotal)}
              </p>
            </div>

            {onOpenCategoryManager && (
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>+ Tambah Kategori</span>
              </button>
            )}
          </div>

          {/* Segmented Switch: Kategori Utama vs Subkategori */}
          <div className="flex items-center gap-1 p-1 bg-[#f0f4f1] rounded-xl mb-4">
            <button
              type="button"
              onClick={() => setAnalysisMode('main')}
              className={`flex-1 min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                analysisMode === 'main'
                  ? 'bg-white text-[#173b35] shadow-xs'
                  : 'text-[#5b6b63] hover:text-[#182420]'
              }`}
            >
              Kategori Utama
            </button>
            <button
              type="button"
              onClick={() => setAnalysisMode('sub')}
              className={`flex-1 min-h-[34px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                analysisMode === 'sub'
                  ? 'bg-white text-[#173b35] shadow-xs'
                  : 'text-[#5b6b63] hover:text-[#182420]'
              }`}
            >
              Subkategori / Butiran
            </button>
          </div>

          {categoryStats.mainItems.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[#64756d] border border-dashed border-[#dce5e0] rounded-xl">
              Tiada perbelanjaan direkodkan dalam tempoh ini.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Donut + Top Summary */}
              <div className="flex items-center gap-5">
                <div className="relative w-28 h-28 shrink-0">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r="54"
                      fill="none"
                      stroke="#edf2ef"
                      strokeWidth="16"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.id}
                        cx="70"
                        cy="70"
                        r="54"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-[10px] font-medium text-[#64756d]">
                      {analysisMode === 'main' ? 'Utama' : 'Sub'}
                    </span>
                    <span className="font-display text-sm font-bold text-[#182420] tabular-nums">
                      {activeDonutSource.length}
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  {activeDonutSource.slice(0, 4).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate text-[#2d3b34] font-medium">
                          {item.label}
                        </span>
                      </span>
                      <span className="font-semibold text-[#182420] tabular-nums shrink-0">
                        {Math.round(item.pct)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hierarchical Main Category OR Flat Subcategory Breakdown */}
              <div className="space-y-3 pt-2 border-t border-[#ecf1ee] max-h-72 overflow-y-auto pr-1">
                {analysisMode === 'main'
                  ? categoryStats.mainItems.map((item) => {
                      const maxCat = categoryStats.mainItems[0]?.total || 1;
                      return (
                        <div key={item.category} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-semibold text-[#182420] truncate">
                              {item.category}{' '}
                              <span className="font-normal text-[#73827a]">
                                ({item.count})
                              </span>
                            </span>
                            <span className="font-bold text-[#182420] tabular-nums shrink-0">
                              {formatRM(item.total)}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#edf2ef] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.max(
                                  3,
                                  (item.total / maxCat) * 100
                                )}%`,
                                backgroundColor: item.color,
                              }}
                            />
                          </div>

                          {/* Subcategory Breakdown nested cleanly without double counting */}
                          {item.hasNamedSubcategories && (
                            <div className="pl-3 pt-0.5 space-y-1 border-l border-[#dce5e0]">
                              {item.subItems.map((sub) => (
                                <div
                                  key={sub.name}
                                  className="flex items-center justify-between gap-2 text-[11px] text-[#47564f]"
                                >
                                  <span className="truncate">
                                    – {sub.name}{' '}
                                    <span className="text-[#8a9991]">
                                      ({sub.count})
                                    </span>
                                  </span>
                                  <span className="font-medium text-[#182420] tabular-nums shrink-0">
                                    {formatRM(sub.total)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  : categoryStats.flatSubItems.map((sub) => {
                      const maxSub =
                        categoryStats.flatSubItems[0]?.total || 1;
                      return (
                        <div
                          key={`${sub.mainCategory}__${sub.subcategory}`}
                          className="space-y-1"
                        >
                          <div className="flex items-center justify-between text-xs gap-2">
                            <div className="min-w-0 truncate">
                              <span className="font-semibold text-[#182420]">
                                {sub.label}
                              </span>
                              <span className="ml-1.5 text-[11px] text-[#64756d]">
                                · {sub.mainCategory} ({sub.count})
                              </span>
                            </div>
                            <span className="font-bold text-[#182420] tabular-nums shrink-0">
                              {formatRM(sub.total)}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#edf2ef] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.max(
                                  3,
                                  (sub.total / maxSub) * 100
                                )}%`,
                                backgroundColor: sub.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Multi-Month Summary Table */}
      {monthlySummary.length > 0 && (
        <section className="bg-white border border-[#dce5e0] rounded-2xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#182420]">
                Ringkasan Bulanan Keseluruhan
              </h2>
              <p className="text-xs text-[#64756d]">
                Klik mana-mana bulan untuk memaparkan rekod bulan tersebut
              </p>
            </div>
            <span className="text-xs text-[#64756d] tabular-nums">
              {monthlySummary.length} bulan direkodkan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e3eae6] text-xs font-semibold text-[#5b6b63]">
                  <th className="py-2.5 pr-3">Bulan</th>
                  <th className="py-2.5 px-3 text-right">Pendapatan</th>
                  <th className="py-2.5 px-3 text-right">Perbelanjaan</th>
                  <th className="py-2.5 px-3 text-right">Simpanan</th>
                  <th className="py-2.5 px-3 text-right">Suami</th>
                  <th className="py-2.5 px-3 text-right">Isteri</th>
                  <th className="py-2.5 pl-3 text-right">Baki Bersih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2ef] tabular-nums">
                {monthlySummary.map((row) => {
                  const net = row.income - row.expense - row.saving;
                  const isActive = row.monthKey === activeMonthKey;
                  return (
                    <tr
                      key={row.monthKey}
                      onClick={() => onSelectMonthFromSummary?.(row.monthKey)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#eef5f1]/70' : 'hover:bg-[#f7faf8]'
                      }`}
                    >
                      <td className="py-3 pr-3 font-semibold text-[#182420] whitespace-nowrap">
                        {formatMonthKeyLabel(row.monthKey)}
                        <span className="ml-2 text-xs font-normal text-[#64756d]">
                          ({row.count})
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-emerald-700 whitespace-nowrap">
                        {formatRM(row.income)}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-red-700 whitespace-nowrap">
                        {formatRM(row.expense)}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-cyan-800 whitespace-nowrap">
                        {formatRM(row.saving)}
                      </td>
                      <td className="py-3 px-3 text-right text-blue-700 whitespace-nowrap">
                        {formatRM(row.husbandExp)}
                      </td>
                      <td className="py-3 px-3 text-right text-pink-700 whitespace-nowrap">
                        {formatRM(row.wifeExp)}
                      </td>
                      <td
                        className={`py-3 pl-3 text-right font-bold whitespace-nowrap ${
                          net >= 0 ? 'text-[#182420]' : 'text-red-700'
                        }`}
                      >
                        {formatRM(net)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
