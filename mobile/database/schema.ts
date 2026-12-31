import type { SQLiteDatabase } from 'expo-sqlite';

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS local_customers (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      aliases TEXT NOT NULL DEFAULT '',
      balance REAL NOT NULL DEFAULT 0,
      last_activity_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS local_transactions (
      id TEXT PRIMARY KEY NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      amount REAL NOT NULL,
      item_note TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL,
      payment_mode TEXT NOT NULL DEFAULT 'credit',
      sync_status TEXT NOT NULL DEFAULT 'committed',
      transcript TEXT,
      audio_uri TEXT,
      audio_duration_sec REAL NOT NULL DEFAULT 0,
      confidence_score REAL NOT NULL DEFAULT 1.0,
      is_paid INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audio_recordings (
      id TEXT PRIMARY KEY NOT NULL,
      transaction_id TEXT,
      local_uri TEXT NOT NULL,
      duration_sec REAL NOT NULL DEFAULT 0,
      language TEXT NOT NULL DEFAULT 'gu',
      transcript TEXT,
      sync_status TEXT NOT NULL DEFAULT 'saved_local',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      retry_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}
