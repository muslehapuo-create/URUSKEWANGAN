import React, { useState } from 'react';
import { AlertTriangle, FileSpreadsheet, Trash2, X } from 'lucide-react';
import type { BudgetConfig, DateRange, TransactionRecord } from '../types';
import { formatRangeLabel, formatRM } from '../lib/dateUtils';
import { exportTransactionsToExcel } from '../lib/exportUtils';

interface ClearRangeModalProps {
  isOpen: boolean;
  range: DateRange;
  targetRecords: TransactionRecord[];
  budgetConfig: BudgetConfig;
  onClose: () => void;
  onConfirmClear: (ids: string[]) => Promise<void>;
}

export const ClearRangeModal: React.FC<ClearRangeModalProps> = ({
  isOpen,
  range,
  targetRecords,
  budgetConfig,
  onClose,
  onConfirmClear,
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const totalAmount = targetRecords.reduce(
    (sum, r) => sum + Number(r.amount || 0),
    0
  );
  const rangeLabel = formatRangeLabel(range);

  const handleBackupFirst = () => {
    exportTransactionsToExcel(
      targetRecords,
      budgetConfig,
      `sandaran-${range.start}-hingga-${range.end}.xlsx`,
      rangeLabel
    );
  };

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirmClear(targetRecords.map((r) => r.id));
      setAcknowledged(false);
      onClose();
    } catch {
      setError(
        'Tidak berjaya memadam semua rekod dalam Cloud Firestore. Sila semak sambungan internet dan cuba lagi.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-range-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#dce5e0] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e8efeb] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-red-700">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h2
              id="clear-range-title"
              className="font-display text-base font-bold text-[#182420]"
            >
              Kosongkan Rekod Julat Ini
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5b6b63] hover:bg-[#f0f4f1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#36443d] leading-relaxed">
            Anda akan memadam{' '}
            <strong className="text-[#182420] tabular-nums">
              {targetRecords.length} rekod transaksi
            </strong>{' '}
            dalam julat tarikh{' '}
            <strong className="text-[#182420] tabular-nums">{rangeLabel}</strong>{' '}
            (jumlah nilai{' '}
            <strong className="text-[#182420] tabular-nums">
              {formatRM(totalAmount)}
            </strong>
            ).
          </p>

          <div className="rounded-xl bg-[#f7faf8] border border-[#dce5e0] p-3.5 text-xs text-[#47564f] space-y-1.5">
            <p>
              • Rekod pada bulan atau tarikh lain di luar julat ini <strong>tidak akan dipadam</strong>.
            </p>
            <p>
              • Akaun keluarga, tetapan bajet, dan konfigurasi Firebase <strong>kekal selamat</strong>.
            </p>
            <p>
              • Pemadaman akan dikemas kini terus dalam Cloud Firestore dan tidak boleh dipulihkan selepas disahkan.
            </p>
          </div>

          <button
            type="button"
            onClick={handleBackupFirst}
            className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Muat Turun Sandaran Excel Dahulu</span>
          </button>

          <label className="flex items-start gap-2.5 text-xs text-[#36443d] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-red-600 rounded"
            />
            <span>
              Saya sahkan untuk memadam {targetRecords.length} rekod dalam julat{' '}
              {rangeLabel} daripada Cloud Firestore.
            </span>
          </label>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-sm font-semibold text-[#47564f] bg-white border border-[#d6e0da] hover:bg-[#f4f7f5] rounded-xl"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!acknowledged || deleting}
              onClick={handleConfirm}
              className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>{deleting ? 'Sedang memadam...' : 'Padam Rekod Julat Ini'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
