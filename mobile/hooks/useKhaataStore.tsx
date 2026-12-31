import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import {
  createCustomer,
  createTransaction,
  getAllCustomers,
  getAllTransactions,
  getAppSettings,
  getDashboardSummary,
  syncPendingTransactions,
  updateAppSetting,
} from '@/database/queries';
import { seedDatabaseIfEmpty } from '@/database/seed';
import type {
  AppSettings,
  Customer,
  DashboardSummary,
  ExtractedTransactionDraft,
  LanguageCode,
  Transaction,
  TransactionType,
} from '@/types/khaata';

interface KhaataContextValue {
  isReady: boolean;
  isSyncing: boolean;
  summary: DashboardSummary;
  transactions: Transaction[];
  customers: Customer[];
  settings: AppSettings;
  pendingDraft: ExtractedTransactionDraft | null;
  setPendingDraft: (draft: ExtractedTransactionDraft | null) => void;
  refresh: () => Promise<void>;
  toggleOnlineMock: () => Promise<void>;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  updateSetting: (key: keyof AppSettings, value: string) => Promise<void>;
  syncNow: () => Promise<number>;
  commitTransaction: (input: {
    customerId: string | null;
    customerName: string;
    amount: number;
    itemNote: string;
    type: TransactionType;
    transcript: string | null;
    audioUri: string | null;
    audioDurationSec: number;
    confidenceScore: number;
  }) => Promise<Transaction>;
  addCustomer: (input: { name: string; phone: string; aliases?: string }) => Promise<Customer>;
}

const DEFAULT_SUMMARY: DashboardSummary = {
  todaySales: 0,
  todayEntriesCount: 0,
  totalUdhaar: 0,
  dueCustomersCount: 0,
  paymentReceivedToday: 0,
  paymentsTodayCount: 0,
  pendingSyncCount: 0,
};

const DEFAULT_SETTINGS: AppSettings = {
  businessName: 'Chetan Bhai Kirana',
  ownerName: 'Chetan Bhai',
  preferredLanguage: 'en',
  isOnlineMock: true,
  retainAudio: true,
};

const KhaataContext = createContext<KhaataContextValue | null>(null);

export function KhaataProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [isReady, setIsReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [summary, setSummary] = useState<DashboardSummary>(DEFAULT_SUMMARY);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [pendingDraft, setPendingDraft] = useState<ExtractedTransactionDraft | null>(null);

  const refresh = useCallback(async () => {
    const [sum, txns, custs, cfg] = await Promise.all([
      getDashboardSummary(db),
      getAllTransactions(db),
      getAllCustomers(db),
      getAppSettings(db),
    ]);
    setSummary(sum);
    setTransactions(txns);
    setCustomers(custs);
    setSettings(cfg);
  }, [db]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await seedDatabaseIfEmpty(db);
      if (mounted) {
        await refresh();
        setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [db, refresh]);

  const toggleOnlineMock = useCallback(async () => {
    const next = !settings.isOnlineMock;
    await updateAppSetting(db, 'isOnlineMock', String(next));
    await refresh();
  }, [db, settings.isOnlineMock, refresh]);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      await updateAppSetting(db, 'preferredLanguage', lang);
      await refresh();
    },
    [db, refresh]
  );

  const updateSetting = useCallback(
    async (key: keyof AppSettings, value: string) => {
      await updateAppSetting(db, key, value);
      await refresh();
    },
    [db, refresh]
  );

  const syncNow = useCallback(async () => {
    if (!settings.isOnlineMock) return 0;
    setIsSyncing(true);
    try {
      await new Promise((r) => setTimeout(r, 600));
      const synced = await syncPendingTransactions(db);
      await refresh();
      return synced;
    } finally {
      setIsSyncing(false);
    }
  }, [db, settings.isOnlineMock, refresh]);

  const commitTransaction = useCallback(
    async (input: {
      customerId: string | null;
      customerName: string;
      amount: number;
      itemNote: string;
      type: TransactionType;
      transcript: string | null;
      audioUri: string | null;
      audioDurationSec: number;
      confidenceScore: number;
    }) => {
      const paymentMode =
        input.type === 'credit_given'
          ? 'credit'
          : input.type === 'cash_sale'
            ? 'cash'
            : 'upi';

      // If device is offline, save locally as saved_local so it is never silently marked synced
      const syncStatus = settings.isOnlineMock ? 'committed' : 'saved_local';

      const created = await createTransaction(db, {
        ...input,
        paymentMode,
        syncStatus,
      });
      await refresh();
      return created;
    },
    [db, settings.isOnlineMock, refresh]
  );

  const addCustomer = useCallback(
    async (input: { name: string; phone: string; aliases?: string }) => {
      const created = await createCustomer(db, input);
      await refresh();
      return created;
    },
    [db, refresh]
  );

  return (
    <KhaataContext.Provider
      value={{
        isReady,
        isSyncing,
        summary,
        transactions,
        customers,
        settings,
        pendingDraft,
        setPendingDraft,
        refresh,
        toggleOnlineMock,
        setLanguage,
        updateSetting,
        syncNow,
        commitTransaction,
        addCustomer,
      }}
    >
      {children}
    </KhaataContext.Provider>
  );
}

export function useKhaataStore(): KhaataContextValue {
  const ctx = useContext(KhaataContext);
  if (!ctx) {
    throw new Error('useKhaataStore must be used inside KhaataProvider');
  }
  return ctx;
}
