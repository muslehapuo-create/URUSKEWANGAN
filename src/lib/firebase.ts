import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
  type Firestore,
} from 'firebase/firestore';
import { firebaseConfig } from '../firebase-config.js';
import type {
  BudgetConfig,
  CategoryConfig,
  CategoryItem,
  TransactionKind,
  TransactionRecord,
} from '../types';
import {
  cloneDefaultCategoryConfig,
  normalizeMoneySource,
  normalizePayer,
} from './constants';

const BUDGET_DOC_ID = '_budget_settings';
const CATEGORY_DOC_ID = '_category_settings';
const LEGACY_BUDGET_PREFIX = 'myexpense_budget_v1_';
const CATEGORY_LOCAL_PREFIX = 'myexpense_categories_v1_';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

let db: Firestore;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch {
  db = getFirestore(app);
}

export { db };

export function getAuthErrorMessage(code?: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Format emel tidak sah. Sila semak semula.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Emel atau kata laluan tidak tepat. Sila cuba lagi.';
    case 'auth/email-already-in-use':
      return 'Emel ini sudah berdaftar. Sila log masuk menggunakan emel tersebut.';
    case 'auth/weak-password':
      return 'Kata laluan terlalu lemah. Gunakan sekurang-kurangnya 6 aksara.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percubaan. Sila tunggu sebentar dan cuba lagi.';
    case 'auth/network-request-failed':
      return 'Tiada sambungan internet. Sila semak rangkaian anda.';
    default:
      return `Ralat pengesahan (${code || 'tidak diketahui'}). Sila cuba lagi.`;
  }
}

export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
};

export function loadLocalBudgetFallback(uid?: string): BudgetConfig {
  try {
    const raw = localStorage.getItem(`${LEGACY_BUDGET_PREFIX}${uid || 'local'}`);
    if (!raw) return { defaultMonthlyBudget: 0, monthlyBudgets: {} };
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'number') {
      return { defaultMonthlyBudget: parsed, monthlyBudgets: {} };
    }
    if (parsed && typeof parsed === 'object') {
      return {
        defaultMonthlyBudget: Number(parsed.defaultMonthlyBudget || 0),
        monthlyBudgets: parsed.monthlyBudgets || {},
      };
    }
  } catch {
    // ignore malformed local storage
  }
  return { defaultMonthlyBudget: 0, monthlyBudgets: {} };
}

function saveLocalBudgetMirror(uid: string, config: BudgetConfig) {
  try {
    localStorage.setItem(
      `${LEGACY_BUDGET_PREFIX}${uid}`,
      JSON.stringify(config)
    );
  } catch {
    // ignore storage quota errors
  }
}

function sanitizeCategoryList(raw: unknown, fallback: CategoryItem[]): CategoryItem[] {
  if (!Array.isArray(raw)) return fallback;
  const result: CategoryItem[] = [];
  const seen = new Set<string>();
  raw.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as { name?: unknown; subcategories?: unknown };
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name || seen.has(name.toLowerCase())) return;
    seen.add(name.toLowerCase());
    const subs: string[] = [];
    const subSeen = new Set<string>();
    if (Array.isArray(obj.subcategories)) {
      obj.subcategories.forEach((s) => {
        if (typeof s !== 'string') return;
        const trimmed = s.trim();
        if (trimmed && !subSeen.has(trimmed.toLowerCase())) {
          subSeen.add(trimmed.toLowerCase());
          subs.push(trimmed);
        }
      });
    }
    result.push({ name, subcategories: subs });
  });
  return result.length > 0 ? result : fallback;
}

function normalizeCategoryConfig(raw: Record<string, unknown>): CategoryConfig {
  const defaults = cloneDefaultCategoryConfig();
  return {
    expense: sanitizeCategoryList(raw.expense, defaults.expense),
    income: sanitizeCategoryList(raw.income, defaults.income),
    saving: sanitizeCategoryList(raw.saving, defaults.saving),
  };
}

export function loadLocalCategoryFallback(uid?: string): CategoryConfig {
  try {
    const raw = localStorage.getItem(`${CATEGORY_LOCAL_PREFIX}${uid || 'local'}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return normalizeCategoryConfig(parsed as Record<string, unknown>);
      }
    }
  } catch {
    // ignore
  }
  return cloneDefaultCategoryConfig();
}

function saveLocalCategoryMirror(uid: string, config: CategoryConfig) {
  try {
    localStorage.setItem(
      `${CATEGORY_LOCAL_PREFIX}${uid}`,
      JSON.stringify(config)
    );
  } catch {
    // ignore
  }
}

export function subscribeUserFinanceData(
  uid: string,
  onTransactions: (records: TransactionRecord[]) => void,
  onBudget: (budget: BudgetConfig) => void,
  onCategories: (categories: CategoryConfig) => void,
  onError: (err: Error) => void
) {
  const colRef = collection(db, 'users', uid, 'transactions');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const txList: TransactionRecord[] = [];
      let cloudBudget: BudgetConfig | null = null;
      let cloudCategories: CategoryConfig | null = null;

      snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;

        if (docSnap.id === CATEGORY_DOC_ID || data.settingType === 'categories') {
          cloudCategories = normalizeCategoryConfig(data);
          return;
        }

        if (docSnap.id === BUDGET_DOC_ID || data.isSetting === true) {
          cloudBudget = {
            defaultMonthlyBudget: Number(data.defaultMonthlyBudget || 0),
            monthlyBudgets:
              (data.monthlyBudgets as Record<string, number>) || {},
            updatedAt:
              typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
          };
          return;
        }

        const kind =
          data.kind === 'income' || data.kind === 'saving'
            ? data.kind
            : 'expense';

        txList.push({
          id: String(data.id || docSnap.id),
          date: String(data.date || ''),
          kind,
          category: String(data.category || 'Lain-lain'),
          subcategory:
            typeof data.subcategory === 'string'
              ? data.subcategory.trim()
              : '',
          amount: Number(data.amount || 0),
          payer: normalizePayer(
            typeof data.payer === 'string' ? data.payer : undefined
          ),
          source: normalizeMoneySource(
            typeof data.source === 'string' ? data.source : undefined
          ),
          note: String(data.note || ''),
          extraNote:
            typeof data.extraNote === 'string' ? data.extraNote : '',
          purpose: typeof data.purpose === 'string' ? data.purpose : '',
          receiptNo: typeof data.receiptNo === 'string' ? data.receiptNo : '',
          otherInfo: typeof data.otherInfo === 'string' ? data.otherInfo : '',
          updatedAt:
            typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
        });
      });

      onTransactions(txList);

      if (cloudBudget) {
        saveLocalBudgetMirror(uid, cloudBudget);
        onBudget(cloudBudget);
      } else {
        onBudget(loadLocalBudgetFallback(uid));
      }

      if (cloudCategories) {
        saveLocalCategoryMirror(uid, cloudCategories);
        onCategories(cloudCategories);
      } else {
        onCategories(loadLocalCategoryFallback(uid));
      }
    },
    (error) => {
      onError(error);
    }
  );
}

export async function saveTransactionToCloud(
  uid: string,
  item: TransactionRecord
): Promise<void> {
  const ref = doc(db, 'users', uid, 'transactions', String(item.id));
  await setDoc(ref, {
    id: String(item.id),
    date: item.date,
    kind: item.kind,
    category: item.category,
    subcategory: item.subcategory?.trim() || '',
    amount: Number(item.amount),
    payer: item.payer,
    source: item.source,
    note: item.note,
    extraNote: item.extraNote?.trim() || '',
    purpose: item.purpose?.trim() || '',
    receiptNo: item.receiptNo?.trim() || '',
    otherInfo: item.otherInfo?.trim() || '',
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteTransactionFromCloud(
  uid: string,
  id: string
): Promise<void> {
  if (id === BUDGET_DOC_ID || id === CATEGORY_DOC_ID) return;
  const ref = doc(db, 'users', uid, 'transactions', String(id));
  await deleteDoc(ref);
}

export async function deleteTransactionsBatchFromCloud(
  uid: string,
  ids: string[]
): Promise<void> {
  const safeIds = ids.filter(
    (id) => id && id !== BUDGET_DOC_ID && id !== CATEGORY_DOC_ID
  );
  const chunkSize = 450;
  for (let i = 0; i < safeIds.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = safeIds.slice(i, i + chunkSize);
    slice.forEach((id) => {
      batch.delete(doc(db, 'users', uid, 'transactions', String(id)));
    });
    await batch.commit();
  }
}

export async function saveBudgetToCloud(
  uid: string,
  config: BudgetConfig
): Promise<void> {
  const payload = {
    isSetting: true,
    defaultMonthlyBudget: Number(config.defaultMonthlyBudget || 0),
    monthlyBudgets: config.monthlyBudgets || {},
    updatedAt: new Date().toISOString(),
  };
  saveLocalBudgetMirror(uid, payload);
  const ref = doc(db, 'users', uid, 'transactions', BUDGET_DOC_ID);
  await setDoc(ref, payload);
}

export async function saveCategoriesToCloud(
  uid: string,
  config: CategoryConfig
): Promise<void> {
  const payload = {
    isSetting: true,
    settingType: 'categories',
    expense: config.expense,
    income: config.income,
    saving: config.saving,
    updatedAt: new Date().toISOString(),
  };
  saveLocalCategoryMirror(uid, config);
  const ref = doc(db, 'users', uid, 'transactions', CATEGORY_DOC_ID);
  await setDoc(ref, payload);
}

export async function renameCategoryInTransactionsBatch(
  uid: string,
  kind: TransactionKind,
  records: TransactionRecord[],
  oldCategory: string,
  newCategory: string,
  oldSubcategory?: string,
  newSubcategory?: string
): Promise<number> {
  const matching = records.filter((r) => {
    if (r.kind !== kind) return false;
    if (oldSubcategory !== undefined) {
      return (
        r.category === oldCategory &&
        (r.subcategory || '') === oldSubcategory
      );
    }
    return r.category === oldCategory;
  });

  if (matching.length === 0) return 0;

  const now = new Date().toISOString();
  const chunkSize = 450;
  for (let i = 0; i < matching.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = matching.slice(i, i + chunkSize);
    slice.forEach((rec) => {
      const docRef = doc(db, 'users', uid, 'transactions', String(rec.id));
      const updates: Record<string, unknown> = {
        updatedAt: now,
      };
      if (oldSubcategory !== undefined && newSubcategory !== undefined) {
        updates.subcategory = newSubcategory;
      } else {
        updates.category = newCategory;
      }
      batch.set(docRef, updates, { merge: true });
    });
    await batch.commit();
  }

  return matching.length;
}
