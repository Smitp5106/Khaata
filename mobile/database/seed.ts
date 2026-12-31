import type { SQLiteDatabase } from 'expo-sqlite';

export async function seedDatabaseIfEmpty(db: SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM local_customers'
  );
  if (existing && existing.count > 0) {
    return;
  }

  const now = new Date();
  const todayAt = (hour: number, minute: number) => {
    const d = new Date(now);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  const yesterdayAt = (hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  await db.withTransactionAsync(async () => {
    // Seed realistic Indian small business customers (including two "Ramesh" for CATE disambiguation)
    const customers = [
      {
        id: 'cust-ramesh-patel',
        name: 'Rameshbhai Patel',
        phone: '+91 98765 43210',
        aliases: 'Ramesh, Rameshbhai, Patel',
        balance: 3250,
        lastActivityAt: todayAt(10, 42),
      },
      {
        id: 'cust-ramesh-shah',
        name: 'Rameshbhai Shah',
        phone: '+91 98765 11223',
        aliases: 'Ramesh, Rameshbhai S, Shah',
        balance: 1850,
        lastActivityAt: yesterdayAt(18, 15),
      },
      {
        id: 'cust-geetaben',
        name: 'Geetaben Sharma',
        phone: '+91 98250 55443',
        aliases: 'Geeta, Geetaben',
        balance: 900,
        lastActivityAt: todayAt(9, 15),
      },
      {
        id: 'cust-sureshbhai',
        name: 'Sureshbhai Modi',
        phone: '+91 98980 77889',
        aliases: 'Suresh, Sureshbhai',
        balance: 4450,
        lastActivityAt: todayAt(8, 50),
      },
      {
        id: 'cust-maheshbhai',
        name: 'Maheshbhai Desai',
        phone: '+91 97240 33112',
        aliases: 'Mahesh, Maheshbhai',
        balance: 8000,
        lastActivityAt: yesterdayAt(16, 30),
      },
    ];

    for (const c of customers) {
      await db.runAsync(
        `INSERT INTO local_customers (id, name, phone, aliases, balance, last_activity_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [c.id, c.name, c.phone, c.aliases, c.balance, c.lastActivityAt, c.lastActivityAt]
      );
    }

    const transactions = [
      {
        id: 'txn-001',
        customerId: 'cust-ramesh-patel',
        customerName: 'Rameshbhai Patel',
        amount: 500,
        itemNote: 'Grocery items',
        type: 'credit_given',
        paymentMode: 'credit',
        syncStatus: 'committed',
        transcript: 'રમેશભાઈના ₹૫૦૦ કરિયાણાના ઉધાર લખો.',
        confidenceScore: 0.94,
        isPaid: 0,
        createdAt: todayAt(10, 42),
      },
      {
        id: 'txn-002',
        customerId: 'cust-geetaben',
        customerName: 'Geetaben Sharma',
        amount: 300,
        itemNote: 'Milk & Tea',
        type: 'payment_received',
        paymentMode: 'upi',
        syncStatus: 'committed',
        transcript: 'Geetaben ne ₹300 jama karavya.',
        confidenceScore: 0.96,
        isPaid: 1,
        createdAt: todayAt(9, 15),
      },
      {
        id: 'txn-003',
        customerId: 'cust-sureshbhai',
        customerName: 'Sureshbhai Modi',
        amount: 750,
        itemNote: 'Voice Note #12',
        type: 'credit_given',
        paymentMode: 'credit',
        syncStatus: 'saved_local',
        transcript: 'Sureshbhai na ₹750 tel ane khand na udhaar.',
        confidenceScore: 0.78,
        isPaid: 0,
        createdAt: todayAt(8, 50),
      },
      {
        id: 'txn-004',
        customerId: null,
        customerName: 'Walk-in Cash Sale',
        amount: 1150,
        itemNote: 'Morning Tea & Snacks',
        type: 'cash_sale',
        paymentMode: 'cash',
        syncStatus: 'committed',
        transcript: null,
        confidenceScore: 1.0,
        isPaid: 1,
        createdAt: todayAt(8, 10),
      },
      {
        id: 'txn-005',
        customerId: 'cust-maheshbhai',
        customerName: 'Maheshbhai Desai',
        amount: 2550,
        itemNote: 'Monthly Kirana Payment',
        type: 'payment_received',
        paymentMode: 'cash',
        syncStatus: 'committed',
        transcript: 'Maheshbhai gave ₹2550 cash.',
        confidenceScore: 0.98,
        isPaid: 1,
        createdAt: todayAt(7, 45),
      },
      {
        id: 'txn-006',
        customerId: 'cust-ramesh-shah',
        customerName: 'Rameshbhai Shah',
        amount: 1850,
        itemNote: 'Rice & Dal 20kg',
        type: 'credit_given',
        paymentMode: 'credit',
        syncStatus: 'committed',
        transcript: 'Ramesh Shah ₹1850 udhaar.',
        confidenceScore: 0.91,
        isPaid: 0,
        createdAt: yesterdayAt(18, 15),
      },
    ];

    for (const t of transactions) {
      await db.runAsync(
        `INSERT INTO local_transactions (
          id, customer_id, customer_name, amount, item_note, type, payment_mode,
          sync_status, transcript, audio_uri, audio_duration_sec, confidence_score,
          is_paid, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?)`,
        [
          t.id,
          t.customerId,
          t.customerName,
          t.amount,
          t.itemNote,
          t.type,
          t.paymentMode,
          t.syncStatus,
          t.transcript,
          t.confidenceScore,
          t.isPaid,
          t.createdAt,
          t.createdAt,
        ]
      );
    }

    // Default app settings
    const defaultSettings: Array<[string, string]> = [
      ['businessName', 'Chetan Bhai Kirana'],
      ['ownerName', 'Chetan Bhai'],
      ['preferredLanguage', 'en'],
      ['isOnlineMock', 'true'],
      ['retainAudio', 'true'],
    ];
    for (const [k, v] of defaultSettings) {
      await db.runAsync('INSERT INTO app_settings (key, value) VALUES (?, ?)', [k, v]);
    }
  });
}
