import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CategoryConfig,
  TransactionKind,
  TransactionRecord,
} from '../types';
import { KIND_LABELS } from '../lib/constants';

interface CategoryManagerModalProps {
  isOpen: boolean;
  initialKind?: TransactionKind;
  categoryConfig: CategoryConfig;
  allRecords: TransactionRecord[];
  onClose: () => void;
  onAddMainCategory: (kind: TransactionKind, name: string) => Promise<void>;
  onRenameMainCategory: (
    kind: TransactionKind,
    oldName: string,
    newName: string
  ) => Promise<void>;
  onDeleteMainCategory: (kind: TransactionKind, name: string) => Promise<void>;
  onAddSubcategory: (
    kind: TransactionKind,
    mainCategory: string,
    subName: string
  ) => Promise<void>;
  onRenameSubcategory: (
    kind: TransactionKind,
    mainCategory: string,
    oldSub: string,
    newSub: string
  ) => Promise<void>;
  onDeleteSubcategory: (
    kind: TransactionKind,
    mainCategory: string,
    subName: string
  ) => Promise<void>;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  initialKind = 'expense',
  categoryConfig,
  allRecords,
  onClose,
  onAddMainCategory,
  onRenameMainCategory,
  onDeleteMainCategory,
  onAddSubcategory,
  onRenameSubcategory,
  onDeleteSubcategory,
}) => {
  const [activeKind, setActiveKind] = useState<TransactionKind>(initialKind);
  const [newMainName, setNewMainName] = useState('');
  const [expandedMain, setExpandedMain] = useState<string | null>(null);
  const [newSubInputs, setNewSubInputs] = useState<Record<string, string>>({});
  const [editingMain, setEditingMain] = useState<{
    oldName: string;
    value: string;
  } | null>(null);
  const [editingSub, setEditingSub] = useState<{
    main: string;
    oldSub: string;
    value: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveKind(initialKind);
      setExpandedMain(null);
      setEditingMain(null);
      setEditingSub(null);
      setError(null);
    }
  }, [isOpen, initialKind]);

  const usageStats = useMemo(() => {
    const mainCount = new Map<string, number>();
    const subCount = new Map<string, number>();
    allRecords.forEach((r) => {
      if (r.kind !== activeKind) return;
      mainCount.set(r.category, (mainCount.get(r.category) || 0) + 1);
      if (r.subcategory) {
        const key = `${r.category}__${r.subcategory}`;
        subCount.set(key, (subCount.get(key) || 0) + 1);
      }
    });
    return { mainCount, subCount };
  }, [allRecords, activeKind]);

  if (!isOpen) return null;

  const list = categoryConfig[activeKind] || [];

  const handleCreateMain = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMainName.trim();
    if (!trimmed) return;
    if (list.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Kategori "${trimmed}" sudah wujud.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAddMainCategory(activeKind, trimmed);
      setNewMainName('');
      setExpandedMain(trimmed);
    } catch {
      setError('Gagal menambah kategori. Sila cuba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRenameMain = async () => {
    if (!editingMain) return;
    const trimmed = editingMain.value.trim();
    if (!trimmed || trimmed === editingMain.oldName) {
      setEditingMain(null);
      return;
    }
    if (
      list.some(
        (c) =>
          c.name.toLowerCase() === trimmed.toLowerCase() &&
          c.name !== editingMain.oldName
      )
    ) {
      setError(`Kategori "${trimmed}" sudah wujud.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onRenameMainCategory(activeKind, editingMain.oldName, trimmed);
      if (expandedMain === editingMain.oldName) {
        setExpandedMain(trimmed);
      }
      setEditingMain(null);
    } catch {
      setError('Gagal menukar nama kategori. Sila cuba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSub = async (mainName: string) => {
    const raw = (newSubInputs[mainName] || '').trim();
    if (!raw) return;
    const target = list.find((c) => c.name === mainName);
    if (
      target?.subcategories.some((s) => s.toLowerCase() === raw.toLowerCase())
    ) {
      setError(`Subkategori "${raw}" sudah wujud dalam ${mainName}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAddSubcategory(activeKind, mainName, raw);
      setNewSubInputs((prev) => ({ ...prev, [mainName]: '' }));
    } catch {
      setError('Gagal menambah subkategori. Sila cuba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRenameSub = async () => {
    if (!editingSub) return;
    const trimmed = editingSub.value.trim();
    if (!trimmed || trimmed === editingSub.oldSub) {
      setEditingSub(null);
      return;
    }
    const target = list.find((c) => c.name === editingSub.main);
    if (
      target?.subcategories.some(
        (s) =>
          s.toLowerCase() === trimmed.toLowerCase() && s !== editingSub.oldSub
      )
    ) {
      setError(`Subkategori "${trimmed}" sudah wujud dalam ${editingSub.main}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onRenameSubcategory(
        activeKind,
        editingSub.main,
        editingSub.oldSub,
        trimmed
      );
      setEditingSub(null);
    } catch {
      setError('Gagal menukar nama subkategori.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cat-manager-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl border border-[#dce5e0] shadow-xl max-h-[90vh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-[#d1dbd5] rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#e8efeb] flex items-center justify-between gap-3">
          <div>
            <h2
              id="cat-manager-title"
              className="font-display text-lg font-bold text-[#182420]"
            >
              Urus Kategori & Subkategori
            </h2>
            <p className="text-xs text-[#64756d]">
              Tambah, ubah nama atau padam kategori yang belum digunakan dalam transaksi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengurusan kategori"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5b6b63] hover:bg-[#f0f4f1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Kind Selector Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#f0f4f1] rounded-xl">
            {(['expense', 'income', 'saving'] as TransactionKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setActiveKind(k);
                  setExpandedMain(null);
                  setEditingMain(null);
                  setEditingSub(null);
                  setError(null);
                }}
                className={`min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors ${
                  activeKind === k
                    ? 'bg-[#173b35] text-white shadow-xs'
                    : 'text-[#5b6b63] hover:text-[#182420]'
                }`}
              >
                {KIND_LABELS[k]}
              </button>
            ))}
          </div>
        </div>

        {/* Add Main Category Form */}
        <form
          onSubmit={handleCreateMain}
          className="px-5 pt-3 pb-3 border-b border-[#e8efeb] flex items-center gap-2"
        >
          <input
            type="text"
            value={newMainName}
            onChange={(e) => setNewMainName(e.target.value)}
            placeholder={`Tambah kategori utama ${KIND_LABELS[activeKind].toLowerCase()}...`}
            maxLength={50}
            className="flex-1 min-h-[42px] px-3.5 py-2 text-sm bg-[#f8faf9] border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:bg-white focus:border-[#173b35]"
          />
          <button
            type="submit"
            disabled={busy || !newMainName.trim()}
            className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#173b35] hover:bg-[#1f4d45] disabled:opacity-45 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Tambah</span>
          </button>
        </form>

        {error && (
          <div className="mx-5 mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        {/* Categories List */}
        <div className="p-5 overflow-y-auto space-y-2.5 flex-1">
          {list.map((cat) => {
            const count = usageStats.mainCount.get(cat.name) || 0;
            const isExpanded = expandedMain === cat.name;
            const isEditing = editingMain?.oldName === cat.name;

            return (
              <div
                key={cat.name}
                className="border border-[#dce5e0] rounded-xl bg-white overflow-hidden"
              >
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editingMain.value}
                        onChange={(e) =>
                          setEditingMain({
                            ...editingMain,
                            value: e.target.value,
                          })
                        }
                        maxLength={50}
                        autoFocus
                        className="flex-1 min-h-[36px] px-2.5 py-1 text-sm border border-[#173b35] rounded-lg focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleConfirmRenameMain}
                        aria-label="Simpan nama kategori"
                        className="min-w-[34px] min-h-[34px] flex items-center justify-center bg-[#173b35] text-white rounded-lg"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMain(null)}
                        aria-label="Batal"
                        className="min-w-[34px] min-h-[34px] flex items-center justify-center bg-[#f0f4f1] text-[#47564f] rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMain(isExpanded ? null : cat.name)
                        }
                        className="flex-1 flex items-center gap-2 text-left min-h-[36px] min-w-0"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-[#5b6b63] shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[#5b6b63] shrink-0" />
                        )}
                        <span className="font-semibold text-sm text-[#182420] truncate">
                          {cat.name}
                        </span>
                        <span className="text-xs text-[#64756d] tabular-nums shrink-0">
                          · {cat.subcategories.length} subkategori
                          {count > 0 ? ` · ${count} rekod` : ''}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingMain({
                              oldName: cat.name,
                              value: cat.name,
                            })
                          }
                          title="Ubah nama kategori utama"
                          aria-label={`Ubah nama ${cat.name}`}
                          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#47564f] hover:bg-[#eef5f1] hover:text-[#173b35]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {count === 0 ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              onDeleteMainCategory(activeKind, cat.name)
                            }
                            title="Padam kategori yang belum digunakan"
                            aria-label={`Padam ${cat.name}`}
                            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#64756d] hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span
                            title={`Kategori digunakan dalam ${count} transaksi dan dilindungi daripada pemadaman`}
                            className="min-w-[34px] min-h-[34px] flex items-center justify-center text-[#9eb0a6]"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Expanded Subcategories */}
                {isExpanded && (
                  <div className="px-4 py-3 bg-[#f8faf9] border-t border-[#e8efeb] space-y-2.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newSubInputs[cat.name] || ''}
                        onChange={(e) =>
                          setNewSubInputs((prev) => ({
                            ...prev,
                            [cat.name]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCreateSub(cat.name);
                          }
                        }}
                        placeholder={`Tambah subkategori dalam ${cat.name}...`}
                        maxLength={50}
                        className="flex-1 min-h-[38px] px-3 py-1.5 text-xs sm:text-sm bg-white border border-[#d6e0da] rounded-lg text-[#182420] focus:outline-none focus:border-[#173b35]"
                      />
                      <button
                        type="button"
                        disabled={
                          busy || !(newSubInputs[cat.name] || '').trim()
                        }
                        onClick={() => handleCreateSub(cat.name)}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#173b35] bg-[#e9f2ed] hover:bg-[#dcebe3] disabled:opacity-45 rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Subkategori</span>
                      </button>
                    </div>

                    {cat.subcategories.length === 0 ? (
                      <p className="text-xs text-[#64756d]">
                        Tiada subkategori lagi. Tambah subkategori untuk pecahan analisis yang lebih terperinci.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#e8efeb] bg-white border border-[#e3eae6] rounded-lg">
                        {cat.subcategories.map((sub) => {
                          const subUsage =
                            usageStats.subCount.get(`${cat.name}__${sub}`) || 0;
                          const isEditingThisSub =
                            editingSub?.main === cat.name &&
                            editingSub?.oldSub === sub;

                          return (
                            <div
                              key={sub}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-xs sm:text-sm"
                            >
                              {isEditingThisSub ? (
                                <div className="flex-1 flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={editingSub.value}
                                    onChange={(e) =>
                                      setEditingSub({
                                        ...editingSub,
                                        value: e.target.value,
                                      })
                                    }
                                    maxLength={50}
                                    autoFocus
                                    className="flex-1 min-h-[32px] px-2 py-1 text-xs sm:text-sm border border-[#173b35] rounded-lg focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={handleConfirmRenameSub}
                                    aria-label="Simpan subkategori"
                                    className="min-w-[30px] min-h-[30px] flex items-center justify-center bg-[#173b35] text-white rounded-md"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSub(null)}
                                    aria-label="Batal"
                                    className="min-w-[30px] min-h-[30px] flex items-center justify-center bg-[#f0f4f1] text-[#47564f] rounded-md"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="min-w-0 truncate text-[#182420]">
                                    <span>{sub}</span>
                                    {subUsage > 0 && (
                                      <span className="ml-2 text-xs text-[#64756d] tabular-nums">
                                        ({subUsage} rekod)
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingSub({
                                          main: cat.name,
                                          oldSub: sub,
                                          value: sub,
                                        })
                                      }
                                      aria-label={`Ubah nama subkategori ${sub}`}
                                      className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-md text-[#47564f] hover:bg-[#eef5f1]"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                    {subUsage === 0 ? (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          onDeleteSubcategory(
                                            activeKind,
                                            cat.name,
                                            sub
                                          )
                                        }
                                        aria-label={`Padam subkategori ${sub}`}
                                        className="min-w-[30px] min-h-[30px] flex items-center justify-center rounded-md text-[#64756d] hover:bg-red-50 hover:text-red-700"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    ) : (
                                      <span
                                        title={`Subkategori digunakan dalam ${subUsage} rekod`}
                                        className="min-w-[30px] min-h-[30px] flex items-center justify-center text-[#9eb0a6]"
                                      >
                                        <Lock className="w-3 h-3" />
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
