import type {
  Customer,
  ExtractedTransactionDraft,
  LanguageCode,
  TransactionType,
} from '@/types/khaata';

interface SampleUtterance {
  language: LanguageCode;
  transcript: string;
  customerQuery: string;
  amount: number;
  itemNote: string;
  type: TransactionType;
  confidenceScore: number;
}

const SAMPLE_UTTERANCES: Record<LanguageCode, SampleUtterance[]> = {
  gu: [
    {
      language: 'gu',
      transcript: 'રમેશભાઈના ₹૫૦૦ કરિયાણાના ઉધાર લખો.',
      customerQuery: 'Ramesh',
      amount: 500,
      itemNote: 'Grocery items',
      type: 'credit_given',
      confidenceScore: 0.84,
    },
    {
      language: 'gu',
      transcript: 'ગીતાબેને ₹૩૦૦ દૂધ અને ચા ના જમા કરાવ્યા.',
      customerQuery: 'Geeta',
      amount: 300,
      itemNote: 'Milk & Tea',
      type: 'payment_received',
      confidenceScore: 0.95,
    },
  ],
  hi: [
    {
      language: 'hi',
      transcript: 'रमेशभाई के ₹500 किराना के उधार लिखो।',
      customerQuery: 'Ramesh',
      amount: 500,
      itemNote: 'Kirana items',
      type: 'credit_given',
      confidenceScore: 0.86,
    },
    {
      language: 'hi',
      transcript: 'सुरेशभाई ने ₹1200 नकद जमा किए।',
      customerQuery: 'Suresh',
      amount: 1200,
      itemNote: 'Cash repayment',
      type: 'payment_received',
      confidenceScore: 0.94,
    },
  ],
  en: [
    {
      language: 'en',
      transcript: 'Rameshbhai na ₹500 grocery na udhaar lakho.',
      customerQuery: 'Ramesh',
      amount: 500,
      itemNote: 'Grocery items',
      type: 'credit_given',
      confidenceScore: 0.82,
    },
    {
      language: 'en',
      transcript: 'Cash sale ₹250 tea and snacks.',
      customerQuery: 'Walk-in Cash Sale',
      amount: 250,
      itemNote: 'Tea & Snacks',
      type: 'cash_sale',
      confidenceScore: 0.96,
    },
  ],
};

let utteranceCursor = 0;

/**
 * Simulates ASR + CATE extraction locally when no backend is connected.
 * Can be swapped 1:1 with a FastAPI /api/v1/transactions/voice-extract call later.
 */
export function getSimulatedLiveTranscript(language: LanguageCode): SampleUtterance {
  const pool = SAMPLE_UTTERANCES[language];
  const item = pool[utteranceCursor % pool.length];
  return item;
}

export function advanceSampleUtterance(): void {
  utteranceCursor += 1;
}

export function extractTransactionFromTranscript(
  transcript: string,
  language: LanguageCode,
  customers: Customer[],
  audioUri: string | null,
  audioDurationSec: number
): ExtractedTransactionDraft {
  const normalized = transcript.toLowerCase();

  // Extract amount (supports ASCII digits and Gujarati/Devanagari numerals)
  const asciiDigits = transcript
    .replace(/[૦-૯]/g, (d) => String('૦૧૨૩૪૫૬૭૮૯'.indexOf(d)))
    .replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  const amountMatch = asciiDigits.match(/(\d+(?:\.\d{1,2})?)/);
  const amount = amountMatch ? Number(amountMatch[1]) : 500;

  // Determine transaction type
  let type: TransactionType = 'credit_given';
  if (
    normalized.includes('cash sale') ||
    normalized.includes('રોકડ વેચાણ') ||
    normalized.includes('नकद बिक्री')
  ) {
    type = 'cash_sale';
  } else if (
    normalized.includes('jama') ||
    normalized.includes('paid') ||
    normalized.includes('received') ||
    normalized.includes('જમા') ||
    normalized.includes('जमा')
  ) {
    type = 'payment_received';
  }

  // Match customers by name or alias
  const matchedCustomers = customers.filter((c) => {
    const tokens = [c.name, ...c.aliases.split(',')]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return tokens.some((tok) => {
      const firstWord = tok.split(/\s+/)[0];
      return normalized.includes(tok) || (firstWord.length >= 4 && normalized.includes(firstWord));
    });
  });

  const selectedCustomer =
    type === 'cash_sale' ? null : matchedCustomers.length > 0 ? matchedCustomers[0] : customers[0] ?? null;

  const needsDisambiguation = type !== 'cash_sale' && matchedCustomers.length > 1;

  // Extract item note
  let itemNote = 'Grocery items';
  if (normalized.includes('milk') || normalized.includes('દૂધ')) itemNote = 'Milk & Tea';
  else if (normalized.includes('tea') || normalized.includes('snacks')) itemNote = 'Tea & Snacks';
  else if (normalized.includes('rice') || normalized.includes('dal')) itemNote = 'Rice & Dal';
  else if (normalized.includes('repayment') || normalized.includes('cash')) itemNote = 'Cash repayment';

  const displayName = selectedCustomer ? selectedCustomer.name.split(' ')[0] : 'Customer';
  const aiQuestion =
    type === 'credit_given'
      ? `${displayName} nu ₹${amount} udhaar record karvu?`
      : type === 'payment_received'
        ? `${displayName} na ₹${amount} jama record karva?`
        : `₹${amount} cash sale record karvu?`;

  return {
    transcript,
    language,
    customerQuery: selectedCustomer?.name ?? 'Walk-in Cash Sale',
    matchedCustomers,
    selectedCustomer,
    amount,
    itemNote,
    type,
    confidenceScore: needsDisambiguation ? 0.76 : 0.94,
    needsDisambiguation,
    aiQuestion,
    audioUri,
    audioDurationSec,
  };
}
