import type { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import type {
  AppSettings,
  Customer,
  DashboardSummary,
  LanguageCode,
  SyncStatus,
  Transaction,
  TransactionType,
} from '@/types/khaata';

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  aliases: string;
  balance: number;
  last_activity_at: string;
  created_at: string;
}

interface TransactionRow {
  id: string;
  customer_id: string | null;
  customer_name: string;
  amount: number;
  item_note: string;
  type: TransactionType;
  payment_mode: 'credit' | 'cash' | 'upi';
  sync_status: SyncStatus;
  transcript: string | null;
  audio_uri: string | null;
  audio_duration_sec: number;
  confidence_score: number;
  is_paid: number;
  created_at: string;
  updated_at: string;
}

function mapCustomer(r: CustomerRow): Customer {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    aliases: r.aliases,
    balance: r.balance,
    lastActivityAt: r.last_activity_at,
    createdAt: r.created_at,
  };
}

function mapTransaction(r: TransactionRow): Transaction {
  return {
    id: r.id,
    customerId: r.customer_id,
    customerName: r.customer_name,
    amount: r.amount,
    itemNote: r.item_note,
    type: r.type,
    paymentMode: r.payment_mode,
    syncStatus: r.sync_status,
    transcript: r.transcript,
    audioUri: r.audio_uri,
    audioDurationSec: r.audio_duration_sec,
    confidenceScore: r.confidence_score,
    isPaid: r.is_paid === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function getAllCustomers(db: SQLiteDatabase): Promise<Customer[]> {
  const rows = await db.getAllAsync<CustomerRow>(
    'SELECT * FROM local_customers ORDER BY balance DESC, last_activity_at DESC'
  );
  return rows.map(mapCustomer);
}

export async function getCustomerById(db: SQLiteDatabase, id: string): Promise<Customer | null> {
  const row = await db.getFirstAsync<CustomerRow>(
    'SELECT * FROM local_customers WHERE id = ?',
    [id]
  );
  return row ? mapCustomer(row) : null;
}

export async function createCustomer(
  db: SQLiteDatabase,
  input: { name: string; phone: string; aliases?: string }
): Promise<Customer> {
  const id = `cust-${Crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO local_customers (id, name, phone, aliases, balance, last_activity_at, created_at)
     VALUES (?, ?, ?, ?, 0, ?, ?)`,
    [id, input.name.trim(), input.phone.trim(), input.aliases?.trim() ?? input.name.trim(), now, now]
  );
  return {
    id,
    name: input.name.trim(),
    phone: input.phone.trim(),
    aliases: input.aliases?.trim() ?? input.name.trim(),
    balance: 0,
    lastActivityAt: now,
    createdAt: now,
  };
}

export async function getAllTransactions(
  db: SQLiteDatabase,
  limit?: number
): Promise<Transaction[]> {
  const sql = limit
    ? 'SELECT * FROM local_transactions ORDER BY created_at DESC LIMIT ?'
    : 'SELECT * FROM local_transactions ORDER BY created_at DESC';
  const rows = limit
    ? await db.getAllAsync<TransactionRow>(sql, [limit])
    : await db.getAllAsync<TransactionRow>(sql);
  return rows.map(mapTransaction);
}

export async function getTransactionsByCustomer(
  db: SQLiteDatabase,
  customerId: string
): Promise<Transaction[]> {
  const rows = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM local_transactions WHERE customer_id = ? ORDER BY created_at DESC',
    [customerId]
  );
  return rows.map(mapTransaction);
}

export async function createTransaction(
  db: SQLiteDatabase,
  input: {
    customerId: string | null;
    customerName: string;
    amount: number;
    itemNote: string;
    type: TransactionType;
    paymentMode: 'credit' | 'cash' | 'upi';
    syncStatus: SyncStatus;
    transcript: string | null;
    audioUri: string | null;
    audioDurationSec: number;
    confidenceScore: number;
  }
): Promise<Transaction> {
  const id = `txn-${Crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const isPaid = input.type === 'credit_given' ? 0 : 1;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO local_transactions (
        id, customer_id, customer_name, amount, item_note, type, payment_mode,
        sync_status, transcript, audio_uri, audio_duration_sec, confidence_score,
        is_paid, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.customerId,
        input.customerName,
        input.amount,
        input.itemNote,
        input.type,
        input.paymentMode,
        input.syncStatus,
        input.transcript,
        input.audioUri,
        input.audioDurationSec,
        input.confidenceScore,
        isPaid,
        now,
        now,
      ]
    );

    if (input.customerId && input.syncStatus === 'committed') {
      const delta =
        input.type === 'credit_given'
          ? input.amount
          : input.type === 'payment_received'
            ? -input.amount
            : 0;
      if (delta !== 0) {
        await db.runAsync(
          `UPDATE local_customers
           SET balance = MAX(0, balance + ?), last_activity_at = ?
           WHERE id = ?`,
          [delta, now, input.customerId]
        );
      } else {
        await db.runAsync(
          'UPDATE local_customers SET last_activity_at = ? WHERE id = ?',
          [now, input.customerId]
        );
      }
    }

    if (input.syncStatus !== 'committed') {
      await db.runAsync(
        `INSERT INTO sync_queue (id, entity_type, entity_id, status, retry_count, created_at)
         VALUES (?, 'transaction', ?, 'queued', 0, ?)`,
        [`sync-${Crypto.randomUUID()}`, id, now]
      );
    }
  });

  return {
    id,
    customerId: input.customerId,
    customerName: input.customerName,
    amount: input.amount,
    itemNote: input.itemNote,
    type: input.type,
    paymentMode: input.paymentMode,
    syncStatus: input.syncStatus,
    transcript: input.transcript,
    audioUri: input.audioUri,
    audioDurationSec: input.audioDurationSec,
    confidenceScore: input.confidenceScore,
    isPaid: isPaid === 1,
    createdAt: now,
    updatedAt: now,
  };
}

export async function syncPendingTransactions(db: SQLiteDatabase): Promise<number> {
  const pending = await db.getAllAsync<TransactionRow>(
    "SELECT * FROM local_transactions WHERE sync_status != 'committed'"
  );
  if (pending.length === 0) return 0;

  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const txn of pending) {
      await db.runAsync(
        "UPDATE local_transactions SET sync_status = 'committed', updated_at = ? WHERE id = ?",
        [now, txn.id]
      );
      if (txn.customer_id) {
        const delta =
          txn.type === 'credit_given'
            ? txn.amount
            : txn.type === 'payment_received'
              ? -txn.amount
              : 0;
        if (delta !== 0) {
          await db.runAsync(
            `UPDATE local_customers
             SET balance = MAX(0, balance + ?), last_activity_at = ?
             WHERE id = ?`,
            [delta, now, txn.customer_id]
          );
        }
      }
    }
    await db.runAsync("DELETE FROM sync_queue WHERE status = 'queued'");
  });

  return pending.length;
}

export async function getDashboardSummary(db: SQLiteDatabase): Promise<DashboardSummary> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayIso = startOfToday.toISOString();

  const todayTxns = await db.getAllAsync<TransactionRow>(
    'SELECT * FROM local_transactions WHERE created_at >= ?',
    [todayIso]
  );

  let todaySales = 0;
  let paymentReceivedToday = 0;
  let paymentsTodayCount = 0;

  for (const t of todayTxns) {
    if (t.type === 'credit_given' || t.type === 'cash_sale') {
      todaySales += t.amount;
    } else if (t.type === 'payment_received') {
      paymentReceivedToday += t.amount;
      paymentsTodayCount += 1;
    }
  }

  const udhaarRow = await db.getFirstAsync<{ total: number | null; cnt: number }>(
    'SELECT SUM(balance) as total, COUNT(*) as cnt FROM local_customers WHERE balance > 0'
  );

  const pendingRow = await db.getFirstAsync<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM local_transactions WHERE sync_status != 'committed'"
  );

  return {
    todaySales,
    todayEntriesCount: todayTxns.length,
    totalUdhaar: udhaarRow?.total ?? 0,
    dueCustomersCount: udhaarRow?.cnt ?? 0,
    paymentReceivedToday,
    paymentsTodayCount,
    pendingSyncCount: pendingRow?.cnt ?? 0,
  };
}

export async function getAppSettings(db: SQLiteDatabase): Promise<AppSettings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM app_settings'
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    businessName: map.get('businessName') ?? 'Chetan Bhai Kirana',
    ownerName: map.get('ownerName') ?? 'Chetan Bhai',
    preferredLanguage: (map.get('preferredLanguage') as LanguageCode) ?? 'en',
    isOnlineMock: (map.get('isOnlineMock') ?? 'true') === 'true',
    retainAudio: (map.get('retainAudio') ?? 'true') === 'true',
  };
}

export async function updateAppSetting(
  db: SQLiteDatabase,
  key: keyof AppSettings,
  value: string
): Promise<void> {
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}
