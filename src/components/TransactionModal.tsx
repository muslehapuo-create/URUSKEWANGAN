import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FolderPlus, Plus, X } from 'lucide-react';
import type {
  CategoryConfig,
  Payer,
  TransactionKind,
  TransactionRecord,
} from '../types';
import {
  MONEY_SOURCES,
  normalizeMoneySource,
  normalizePayer,
} from '../lib/constants';

interface TransactionModalProps {
  isOpen: boolean;
  editingRecord: TransactionRecord | null;
  defaultDate: string;
  categoryConfig: CategoryConfig;
  onOpenCategoryManager: (kind: TransactionKind) => void;
  onClose: () => void;
  onSave: (record: TransactionRecord) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingRecord,
  defaultDate,
  categoryConfig,
  onOpenCategoryManager,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState(defaultDate);
  const [kind, setKind] = useState<TransactionKind>('expense');
  const [category, setCategory] = useState('Makanan');
  const [subcategory, setSubcategory] = useState('');
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState<Payer>('Suami');
  const [source, setSource] = useState<string>('Gaji Suami');
  const [note, setNote] = useState('');

  // Optional extra fields ("+ Tambah Maklumat")
  const [showExtraInfo, setShowExtraInfo] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [receiptNo, setReceiptNo] = useState('');
  const [extraNote, setExtraNote] = useState('');
  const [otherInfo, setOtherInfo] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingRecord) {
      setDate(editingRecord.date);
      setKind(editingRecord.kind);
      setCategory(editingRecord.category);
      setSubcategory(editingRecord.subcategory || '');
      setAmount(String(editingRecord.amount));
      setPayer(normalizePayer(editingRecord.payer));
      setSource(normalizeMoneySource(editingRecord.source));
      setNote(editingRecord.note || '');

      const p = editingRecord.purpose || '';
      const r = editingRecord.receiptNo || '';
      const en = editingRecord.extraNote || '';
      const oi = editingRecord.otherInfo || '';
      setPurpose(p);
      setReceiptNo(r);
      setExtraNote(en);
      setOtherInfo(oi);
      setShowExtraInfo(Boolean(p || r || en || oi));
    } else {
      const firstCat = categoryConfig.expense[0]?.name || 'Makanan';
      setDate(defaultDate);
      setKind('expense');
      setCategory(firstCat);
      setSubcategory('');
      setAmount('');
      setPayer('Suami');
      setSource('Gaji Suami');
      setNote('');
      setPurpose('');
      setReceiptNo('');
      setExtraNote('');
      setOtherInfo('');
      setShowExtraInfo(false);
    }
  }, [isOpen, editingRecord, defaultDate]);

  const availableCategories = useMemo(() => {
    const list = categoryConfig[kind] || [];
    if (category && !list.some((c) => c.name === category)) {
      return [{ name: category, subcategories: [] }, ...list];
    }
    return list;
  }, [categoryConfig, kind, category]);

  const availableSubcategories = useMemo(() => {
    const found = availableCategories.find((c) => c.name === category);
    const subs = found ? [...found.subcategories] : [];
    if (subcategory && !subs.includes(subcategory)) {
      subs.unshift(subcategory);
    }
    return subs;
  }, [availableCategories, category, subcategory]);

  if (!isOpen) return null;

  const handleKindChange = (newKind: TransactionKind) => {
    setKind(newKind);
    const nextList = categoryConfig[newKind] || [];
    if (!nextList.some((c) => c.name === category)) {
      setCategory(nextList[0]?.name || 'Lain-lain');
      setSubcategory('');
    }
  };

  const handleMainCategoryChange = (newMain: string) => {
    setCategory(newMain);
    const found = (categoryConfig[kind] || []).find((c) => c.name === newMain);
    if (!found || !found.subcategories.includes(subcategory)) {
      setSubcategory('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!date) {
      setError('Sila pilih tarikh transaksi.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Sila masukkan jumlah RM yang sah (lebih daripada 0).');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const record: TransactionRecord = {
        id: editingRecord ? editingRecord.id : String(Date.now()),
        date,
        kind,
        category,
        subcategory: subcategory.trim(),
        amount: numericAmount,
        payer,
        source,
        note: note.trim(),
        purpose: purpose.trim(),
        receiptNo: receiptNo.trim(),
        extraNote: extraNote.trim(),
        otherInfo: otherInfo.trim(),
      };
      await onSave(record);
      onClose();
    } catch {
      setError('Gagal menyimpan transaksi ke Cloud Firestore. Sila cuba lagi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#dce5e0] shadow-xl max-h-[92vh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-[#d1dbd5] rounded-full mx-auto mt-3" />

        <div className="px-5 py-4 border-b border-[#e8efeb] flex items-center justify-between">
          <h2
            id="tx-modal-title"
            className="font-display text-lg font-bold text-[#182420]"
          >
            {editingRecord ? 'Kemaskini Transaksi' : 'Tambah Transaksi Baharu'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup borang"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5b6b63] hover:bg-[#f0f4f1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {/* Transaction Type Segmented Buttons */}
          <div>
            <span className="block text-xs font-semibold text-[#47564f] mb-1.5">
              Jenis Transaksi
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'expense',
                    label: 'Perbelanjaan',
                    activeClass: 'bg-red-600 text-white border-red-600',
                  },
                  {
                    id: 'income',
                    label: 'Pendapatan',
                    activeClass: 'bg-emerald-700 text-white border-emerald-700',
                  },
                  {
                    id: 'saving',
                    label: 'Simpanan',
                    activeClass: 'bg-cyan-700 text-white border-cyan-700',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleKindChange(item.id)}
                  className={`min-h-[44px] px-2 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors ${
                    kind === item.id
                      ? item.activeClass
                      : 'bg-white text-[#47564f] border-[#d6e0da] hover:bg-[#f4f7f5]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Tarikh
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
              />
            </div>

            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Jumlah (RM)
              </label>
              <input
                id="tx-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-semibold bg-white border border-[#d6e0da] rounded-xl text-[#182420] tabular-nums focus:outline-none focus:border-[#173b35]"
              />
            </div>

            {/* Kategori Utama + button "+ Tambah Kategori" */}
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <label
                  htmlFor="tx-category"
                  className="text-xs font-semibold text-[#47564f]"
                >
                  Kategori Utama
                </label>
                <button
                  type="button"
                  onClick={() => onOpenCategoryManager(kind)}
                  className="text-[11px] font-semibold text-[#173b35] hover:underline inline-flex items-center gap-0.5"
                >
                  <FolderPlus className="w-3 h-3" />
                  <span>+ Tambah Kategori</span>
                </button>
              </div>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => handleMainCategoryChange(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
              >
                {availableCategories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Subkategori */}
            <div>
              <label
                htmlFor="tx-subcategory"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Subkategori (Pilihan)
              </label>
              <select
                id="tx-subcategory"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
              >
                <option value="">Umum / Tiada subkategori</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-payer"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Pembayar
              </label>
              <select
                id="tx-payer"
                value={payer}
                onChange={(e) => setPayer(e.target.value as Payer)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
              >
                <option value="Suami">Suami</option>
                <option value="Isteri">Isteri</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-source"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Sumber Wang
              </label>
              <select
                id="tx-source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] focus:outline-none focus:border-[#173b35]"
              >
                {MONEY_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tx-note"
                className="block text-xs font-semibold text-[#47564f] mb-1"
              >
                Keterangan Transaksi
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={120}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Servis kereta pada bulan November"
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:border-[#173b35]"
              />
            </div>
          </div>

          {/* "+ Tambah Maklumat" Optional Section */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowExtraInfo((v) => !v)}
              aria-expanded={showExtraInfo}
              className="w-full min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#173b35] bg-[#f4f8f6] hover:bg-[#e9f2ed] border border-[#dce5e0] rounded-xl flex items-center justify-between transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {showExtraInfo
                    ? 'Sembunyikan Maklumat Tambahan'
                    : '+ Tambah Maklumat (Pilihan)'}
                </span>
              </span>
              {showExtraInfo ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showExtraInfo && (
              <div className="mt-3 p-3.5 rounded-xl bg-[#f8faf9] border border-[#dce5e0] grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="tx-purpose"
                    className="block text-xs font-semibold text-[#47564f] mb-1"
                  >
                    Tujuan Perbelanjaan
                  </label>
                  <input
                    id="tx-purpose"
                    type="text"
                    maxLength={100}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Contoh: Penyelenggaraan berkala"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:border-[#173b35]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tx-receipt"
                    className="block text-xs font-semibold text-[#47564f] mb-1"
                  >
                    Nombor Resit / Rujukan
                  </label>
                  <input
                    id="tx-receipt"
                    type="text"
                    maxLength={60}
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    placeholder="Contoh: INV-2026-114"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] tabular-nums focus:outline-none focus:border-[#173b35]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="tx-extra-note"
                    className="block text-xs font-semibold text-[#47564f] mb-1"
                  >
                    Catatan Tambahan
                  </label>
                  <textarea
                    id="tx-extra-note"
                    rows={2}
                    maxLength={240}
                    value={extraNote}
                    onChange={(e) => setExtraNote(e.target.value)}
                    placeholder="Butiran tambahan seperti nama bengkel, kedai atau nota keluarga..."
                    className="w-full px-3 py-2 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:border-[#173b35]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="tx-other-info"
                    className="block text-xs font-semibold text-[#47564f] mb-1"
                  >
                    Maklumat Lain
                  </label>
                  <input
                    id="tx-other-info"
                    type="text"
                    maxLength={120}
                    value={otherInfo}
                    onChange={(e) => setOtherInfo(e.target.value)}
                    placeholder="Sebarang maklumat lain yang diperlukan (pilihan)"
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:border-[#173b35]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#47564f] bg-white border border-[#d6e0da] hover:bg-[#f4f7f5] rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#173b35] hover:bg-[#1f4d45] rounded-xl disabled:opacity-60"
            >
              {saving
                ? 'Menyimpan...'
                : editingRecord
                ? 'Simpan Perubahan'
                : 'Simpan Rekod'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
