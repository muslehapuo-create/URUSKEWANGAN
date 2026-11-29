import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Target } from 'lucide-react';
import type { BudgetConfig } from '../types';
import { formatMonthKeyLabel, formatRM } from '../lib/dateUtils';

interface BudgetPanelProps {
  monthKey: string;
  monthExpense: number;
  budgetConfig: BudgetConfig;
  onSaveBudget: (
    monthKey: string,
    amount: number,
    applyAsDefault: boolean
  ) => Promise<void>;
}

export const BudgetPanel: React.FC<BudgetPanelProps> = ({
  monthKey,
  monthExpense,
  budgetConfig,
  onSaveBudget,
}) => {
  const specificBudget = budgetConfig.monthlyBudgets[monthKey];
  const effectiveBudget =
    typeof specificBudget === 'number' && specificBudget > 0
      ? specificBudget
      : budgetConfig.defaultMonthlyBudget || 0;

  const [editing, setEditing] = useState(false);
  const [inputAmount, setInputAmount] = useState(
    effectiveBudget > 0 ? String(effectiveBudget) : ''
  );
  const [applyAsDefault, setApplyAsDefault] = useState(
    typeof specificBudget !== 'number'
  );
  const [saving, setSaving] = useState(false);

  const openEditor = () => {
    setInputAmount(effectiveBudget > 0 ? String(effectiveBudget) : '');
    setApplyAsDefault(typeof specificBudget !== 'number');
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(inputAmount);
    if (Number.isNaN(numeric) || numeric < 0) return;

    setSaving(true);
    try {
      await onSaveBudget(monthKey, numeric, applyAsDefault);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const pct =
    effectiveBudget > 0 ? Math.round((monthExpense / effectiveBudget) * 100) : 0;
  const barWidth = Math.min(100, pct);
  const remaining = effectiveBudget - monthExpense;
  const isExceeded = effectiveBudget > 0 && monthExpense > effectiveBudget;
  const isNearLimit = effectiveBudget > 0 && !isExceeded && pct >= 80;

  return (
    <section
      id="bajet-section"
      className="bg-white border border-[#dce5e0] rounded-2xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#eef5f1] text-[#173b35] flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[#182420]">
              Bajet Bulanan
            </h2>
            <p className="text-xs text-[#64756d]">
              Sasaran perbelanjaan untuk {formatMonthKeyLabel(monthKey)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openEditor}
          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#173b35] bg-[#eef5f1] hover:bg-[#e1ede7] rounded-xl inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{effectiveBudget > 0 ? 'Ubah Bajet' : 'Tetapkan Bajet'}</span>
        </button>
      </div>

      {editing ? (
        <form
          onSubmit={handleSubmit}
          className="mt-4 pt-4 border-t border-[#e8efeb] space-y-3"
        >
          <div>
            <label
              htmlFor="budget-input"
              className="block text-xs font-semibold text-[#47564f] mb-1"
            >
              Had Bajet Bulanan (RM)
            </label>
            <input
              id="budget-input"
              type="number"
              min="0"
              step="10"
              required
              value={inputAmount}
              onChange={(e) => setInputAmount(e.target.value)}
              placeholder="Contoh: 4500"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#47564f] cursor-pointer">
            <input
              type="checkbox"
              checked={applyAsDefault}
              onChange={(e) => setApplyAsDefault(e.target.checked)}
              className="w-4 h-4 accent-[#173b35] rounded"
            />
            <span>Gunakan sebagai bajet lalai untuk semua bulan lain</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#5b6b63] bg-white border border-[#d6e0da] rounded-xl hover:bg-[#f4f7f5]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#173b35] hover:bg-[#1f4d45] rounded-xl disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Bajet'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-display text-2xl font-bold text-[#182420] tabular-nums">
              {effectiveBudget > 0 ? formatRM(effectiveBudget) : 'Belum ditetapkan'}
            </div>
            {effectiveBudget > 0 && (
              <div className="text-xs font-semibold tabular-nums text-[#47564f]">
                {pct}% digunakan
              </div>
            )}
          </div>

          <div className="h-3 w-full rounded-full bg-[#edf2ef] overflow-hidden">
            <div
              style={{ width: `${barWidth}%` }}
              className={`h-full rounded-full transition-all duration-300 ${
                isExceeded
                  ? 'bg-red-600'
                  : isNearLimit
                  ? 'bg-amber-500'
                  : 'bg-[#2d6a4f]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5b6b63] tabular-nums">
            <span>Belanja bulan ini: {formatRM(monthExpense)}</span>
            {effectiveBudget > 0 && (
              <span
                className={`font-semibold ${
                  remaining >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {remaining >= 0
                  ? `Baki bajet: ${formatRM(remaining)}`
                  : `Terlebih: ${formatRM(Math.abs(remaining))}`}
              </span>
            )}
          </div>

          {effectiveBudget > 0 && isExceeded && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Perhatian: Perbelanjaan telah melebihi bajet bulanan sebanyak{' '}
                <strong className="tabular-nums">{formatRM(Math.abs(remaining))}</strong>.
              </span>
            </div>
          )}

          {effectiveBudget > 0 && isNearLimit && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Peringatan: Anda telah menggunakan {pct}% daripada bajet bulanan.
              </span>
            </div>
          )}

          {effectiveBudget > 0 && !isExceeded && !isNearLimit && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Perbelanjaan berada dalam kawalan bajet bulanan.</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
