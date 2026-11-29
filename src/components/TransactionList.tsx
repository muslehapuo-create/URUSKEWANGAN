import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import type { BudgetConfig, TransactionRecord } from '../types';
import { KIND_LABELS } from '../lib/constants';
import { formatDateMalay, formatRM } from '../lib/dateUtils';
import {
  exportTransactionsToCSV,
  exportTransactionsToExcel,
} from '../lib/exportUtils';

interface TransactionListProps {
  records: TransactionRecord[];
  allRecords: TransactionRecord[];
  budgetConfig: BudgetConfig;
  periodLabel: string;
  onEdit: (record: TransactionRecord) => void;
  onDelete: (id: string) => Promise<void>;
  onAddNew: () => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  records,
  allRecords,
  budgetConfig,
  periodLabel,
  onEdit,
  onDelete,
  onAddNew,
}) => {
  const [exportScope, setExportScope] = useState<'range' | 'all'>('range');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedRecords = [...records].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const exportTarget = exportScope === 'range' ? sortedRecords : allRecords;

  const handleExportExcel = () => {
    const suffix = exportScope === 'range' ? 'julat' : 'semua';
    exportTransactionsToExcel(
      exportTarget,
      budgetConfig,
      `myexpense-laporan-${suffix}.xlsx`,
      exportScope === 'range' ? periodLabel : 'Semua Rekod'
    );
  };

  const handleExportCSV = () => {
    const suffix = exportScope === 'range' ? 'julat' : 'semua';
    exportTransactionsToCSV(exportTarget, `myexpense-rekod-${suffix}.csv`);
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const renderKindMeta = (kind: TransactionRecord['kind']) => {
    if (kind === 'income') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
          <ArrowDownLeft className="w-3.5 h-3.5" />
          {KIND_LABELS.income}
        </span>
      );
    }
    if (kind === 'saving') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-800">
          <PiggyBank className="w-3.5 h-3.5" />
          {KIND_LABELS.saving}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
        <ArrowUpRight className="w-3.5 h-3.5" />
        {KIND_LABELS.expense}
      </span>
    );
  };

  const formatExtraLine = (r: TransactionRecord) => {
    const parts: string[] = [];
    if (r.purpose) parts.push(`Tujuan: ${r.purpose}`);
    if (r.receiptNo) parts.push(`Resit: ${r.receiptNo}`);
    if (r.extraNote) parts.push(r.extraNote);
    if (r.otherInfo) parts.push(r.otherInfo);
    return parts.join(' · ');
  };

  return (
    <section
      id="transaksi-section"
      className="bg-white border border-[#dce5e0] rounded-2xl p-5"
    >
      {/* Header & Export Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#e8efeb]">
        <div>
          <h2 className="font-display text-base font-bold text-[#182420]">
            Rekod Transaksi
          </h2>
          <p className="text-xs text-[#64756d] tabular-nums">
            {sortedRecords.length} rekod dipaparkan · {periodLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Skop eksport laporan"
            value={exportScope}
            onChange={(e) => setExportScope(e.target.value as 'range' | 'all')}
            className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-[#f8faf9] border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
          >
            <option value="range">
              Eksport Julat Dipilih ({sortedRecords.length})
            </option>
            <option value="all">
              Eksport Semua Rekod ({allRecords.length})
            </option>
          </select>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={exportTarget.length === 0}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] disabled:opacity-45 rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Eksport Excel</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exportTarget.length === 0}
            className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#47564f] bg-white border border-[#d6e0da] hover:bg-[#f4f7f5] disabled:opacity-45 rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Eksport CSV</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {sortedRecords.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm font-medium text-[#5b6b63]">
            Belum ada transaksi untuk tempoh atau penapis yang dipilih.
          </p>
          <button
            type="button"
            onClick={onAddNew}
            className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#173b35] hover:bg-[#1f4d45] rounded-xl inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Transaksi Pertama</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto mt-2">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#e3eae6] text-xs font-semibold text-[#5b6b63]">
                  <th className="py-3 pr-3">Tarikh</th>
                  <th className="py-3 px-3">Keterangan, Kategori & Subkategori</th>
                  <th className="py-3 px-3">Pembayar & Sumber</th>
                  <th className="py-3 px-3">Jenis</th>
                  <th className="py-3 px-3 text-right">Jumlah</th>
                  <th className="py-3 pl-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2ef]">
                {sortedRecords.map((r) => {
                  const isConfirming = confirmDeleteId === r.id;
                  const amountColor =
                    r.kind === 'income'
                      ? 'text-emerald-700'
                      : r.kind === 'saving'
                      ? 'text-cyan-800'
                      : 'text-red-700';
                  const extraLine = formatExtraLine(r);

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-[#f8faf9] transition-colors"
                    >
                      <td className="py-3 pr-3 text-xs font-medium text-[#47564f] tabular-nums whitespace-nowrap align-top">
                        {formatDateMalay(r.date, true)}
                      </td>
                      <td className="py-3 px-3 min-w-[230px] align-top">
                        <div className="font-semibold text-[#182420]">
                          {r.note || r.subcategory || r.category}
                        </div>
                        <div className="text-xs text-[#5b6b63]">
                          <span>{r.category}</span>
                          {r.subcategory && (
                            <>
                              <span className="mx-1.5 text-[#9eb0a6]" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-medium text-[#173b35]">
                                {r.subcategory}
                              </span>
                            </>
                          )}
                        </div>
                        {extraLine && (
                          <div className="mt-1 text-[11px] text-[#64756d] leading-snug">
                            {extraLine}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#47564f] whitespace-nowrap align-top">
                        <span
                          className={`font-semibold ${
                            r.payer === 'Suami'
                              ? 'text-blue-700'
                              : 'text-pink-700'
                          }`}
                        >
                          {r.payer}
                        </span>
                        <span className="mx-1.5 text-[#9eb0a6]" aria-hidden="true">
                          ·
                        </span>
                        <span>{r.source}</span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap align-top">
                        {renderKindMeta(r.kind)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-display font-bold tabular-nums whitespace-nowrap align-top ${amountColor}`}
                      >
                        {r.kind === 'income'
                          ? '+'
                          : r.kind === 'expense'
                          ? '−'
                          : ''}
                        {formatRM(r.amount)}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap align-top">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === r.id}
                              onClick={() => handleConfirmDelete(r.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                            >
                              {deletingId === r.id ? 'Padam...' : 'Sahkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-semibold text-[#47564f] bg-[#f0f4f1] rounded-lg"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(r)}
                              aria-label="Edit transaksi"
                              className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-[#47564f] hover:text-[#173b35] hover:bg-[#eef5f1]"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(r.id)}
                              aria-label="Padam transaksi"
                              className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-[#64756d] hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List Rows */}
          <div className="md:hidden divide-y divide-[#eef2ef] mt-2">
            {sortedRecords.map((r) => {
              const isConfirming = confirmDeleteId === r.id;
              const amountColor =
                r.kind === 'income'
                  ? 'text-emerald-700'
                  : r.kind === 'saving'
                  ? 'text-cyan-800'
                  : 'text-red-700';
              const extraLine = formatExtraLine(r);

              return (
                <div key={r.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#182420] truncate">
                        {r.note || r.subcategory || r.category}
                      </div>
                      <div className="mt-0.5 text-xs text-[#64756d] flex flex-wrap items-center gap-x-1.5">
                        <span className="tabular-nums">
                          {formatDateMalay(r.date, true)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{r.category}</span>
                        {r.subcategory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#173b35]">
                              {r.subcategory}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            r.payer === 'Suami'
                              ? 'text-blue-700'
                              : 'text-pink-700'
                          }`}
                        >
                          {r.payer}
                        </span>
                      </div>
                      {extraLine && (
                        <div className="mt-1 text-[11px] text-[#64756d] leading-snug">
                          {extraLine}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`font-display text-sm font-bold tabular-nums ${amountColor}`}
                      >
                        {r.kind === 'income'
                          ? '+'
                          : r.kind === 'expense'
                          ? '−'
                          : ''}
                        {formatRM(r.amount)}
                      </div>
                      <div className="mt-0.5 flex justify-end">
                        {renderKindMeta(r.kind)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-[#64756d]">
                    <span>Sumber: {r.source}</span>
                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={deletingId === r.id}
                          onClick={() => handleConfirmDelete(r.id)}
                          className="min-h-[34px] px-3 py-1 font-semibold text-white bg-red-600 rounded-lg"
                        >
                          {deletingId === r.id ? 'Padam...' : 'Sahkan Padam'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[34px] px-3 py-1 font-semibold text-[#47564f] bg-[#f0f4f1] rounded-lg"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(r)}
                          className="min-h-[36px] px-2.5 py-1 font-semibold text-[#173b35] hover:bg-[#eef5f1] rounded-lg inline-flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(r.id)}
                          className="min-h-[36px] px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50 rounded-lg inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Padam</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
