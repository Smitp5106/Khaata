export type LanguageCode = 'gu' | 'hi' | 'en';

export type TransactionType = 'credit_given' | 'payment_received' | 'cash_sale';

export type SyncStatus =
  | 'saved_local'
  | 'queued'
  | 'uploading'
  | 'processing'
  | 'needs_clarification'
  | 'awaiting_confirmation'
  | 'committed'
  | 'failed';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  aliases: string;
  balance: number; // positive = customer owes vendor (udhaar)
  lastActivityAt: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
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
  isPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AudioRecording {
  id: string;
  transactionId: string | null;
  localUri: string;
  durationSec: number;
  language: LanguageCode;
  transcript: string | null;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface AppSettings {
  businessName: string;
  ownerName: string;
  preferredLanguage: LanguageCode;
  isOnlineMock: boolean;
  retainAudio: boolean;
}

export interface DashboardSummary {
  todaySales: number;
  todayEntriesCount: number;
  totalUdhaar: number;
  dueCustomersCount: number;
  paymentReceivedToday: number;
  paymentsTodayCount: number;
  pendingSyncCount: number;
}

export interface ExtractedTransactionDraft {
  transcript: string;
  language: LanguageCode;
  customerQuery: string;
  matchedCustomers: Customer[];
  selectedCustomer: Customer | null;
  amount: number;
  itemNote: string;
  type: TransactionType;
  confidenceScore: number;
  needsDisambiguation: boolean;
  aiQuestion: string;
  audioUri: string | null;
  audioDurationSec: number;
}
