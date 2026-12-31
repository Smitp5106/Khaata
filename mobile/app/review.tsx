import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, ChevronDown, Edit3, Mic } from 'lucide-react-native';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import { extractTransactionFromTranscript } from '@/services/mockAiService';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { Customer, TransactionType } from '@/types/khaata';
import { formatINR, getInitials } from '@/utils/format';

export default function ReviewEntryScreen() {
  const router = useRouter();
  const { customers, pendingDraft, setPendingDraft, commitTransaction } = useKhaataStore();

  const initial = pendingDraft ?? {
    transcript: 'Rameshbhai na ₹500 grocery na udhaar lakho.',
    language: 'en' as const,
    customerQuery: 'Rameshbhai Patel',
    matchedCustomers: customers.filter((c) => c.name.toLowerCase().includes('ramesh')),
    selectedCustomer: customers[0] ?? null,
    amount: 500,
    itemNote: 'Grocery items',
    type: 'credit_given' as TransactionType,
    confidenceScore: 0.84,
    needsDisambiguation: true,
    aiQuestion: '',
    audioUri: null,
    audioDurationSec: 4,
  };

  const [transcript, setTranscript] = useState(initial.transcript);
  const [editing, setEditing] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(initial.selectedCustomer);
  const [amountText, setAmountText] = useState(String(initial.amount));
  const [note, setNote] = useState(initial.itemNote);
  const [type, setType] = useState<TransactionType>(initial.type);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const disambiguationList =
    initial.matchedCustomers.length > 1 ? initial.matchedCustomers : customers;

  const amount = Number(amountText) || 0;
  const accentColor = type === 'credit_given' ? Colors.primary : Colors.success;

  const applyEdit = () => {
    setEditing(false);
    const updated = extractTransactionFromTranscript(
      transcript,
      initial.language,
      customers,
      initial.audioUri,
      initial.audioDurationSec
    );
    setAmountText(String(updated.amount));
    setNote(updated.itemNote);
    setType(updated.type);
    if (updated.selectedCustomer) setCustomer(updated.selectedCustomer);
  };

  const handleSave = async () => {
    if (amount <= 0) return;
    setSaving(true);
    try {
      await commitTransaction({
        customerId: type === 'cash_sale' ? null : customer?.id ?? null,
        customerName:
          type === 'cash_sale' ? 'Walk-in Cash Sale' : customer?.name ?? 'Customer',
        amount,
        itemNote: note.trim() || 'Shop entry',
        type,
        transcript,
        audioUri: initial.audioUri,
        audioDurationSec: initial.audioDurationSec,
        confidenceScore: initial.confidenceScore,
      });
      setPendingDraft(null);
      router.replace('/(tabs)/ledger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={20} color={Colors.ink} strokeWidth={IconSize.stroke} />
        </Pressable>
        <Text style={styles.title}>Check & Save</Text>
        {initial.matchedCustomers.length > 1 && type !== 'cash_sale' ? (
          <Pressable
            onPress={() => setPickerOpen(true)}
            style={styles.warnBadge}
            accessibilityRole="button"
          >
            <Text style={styles.warnBadgeText}>
              {initial.matchedCustomers.length}{' '}
              {(customer?.name.split(' ')[0] ?? 'Match').replace(/bhai$/i, '')}?
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: Touch.min }} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Voice Quote */}
        <View style={styles.quoteBox}>
          <View style={styles.quoteTop}>
            <View style={styles.quoteTitleRow}>
              <Mic size={13} color={Colors.primary} strokeWidth={2.2} />
              <Text style={styles.quoteTitle}>VOICE NOTE</Text>
            </View>
            {!editing && (
              <Pressable
                onPress={() => setEditing(true)}
                style={styles.editBtn}
                hitSlop={8}
              >
                <Edit3 size={12} color={Colors.primary} />
                <Text style={styles.editText}>Edit</Text>
              </Pressable>
            )}
          </View>
          {editing ? (
            <View style={{ gap: 8 }}>
              <TextInput
                value={transcript}
                onChangeText={setTranscript}
                multiline
                style={styles.quoteInput}
              />
              <Pressable onPress={applyEdit} style={styles.reExtractBtn}>
                <Text style={styles.reExtractText}>Update Fields</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.quoteBody}>"{transcript}"</Text>
          )}
        </View>

        {/* Big Editable Amount */}
        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>AMOUNT</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.rupee, { color: accentColor }]}>₹</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              style={[styles.amountInput, { color: accentColor }]}
            />
          </View>
        </View>

        {/* Entry Type */}
        <View style={styles.typeRow}>
          {(
            [
              { id: 'credit_given', label: 'Udhaar' },
              { id: 'payment_received', label: 'Received' },
              { id: 'cash_sale', label: 'Cash Sale' },
            ] as const
          ).map((opt) => {
            const active = type === opt.id;
            const bg = opt.id === 'credit_given' ? Colors.primary : Colors.success;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setType(opt.id)}
                style={[
                  styles.typeBtn,
                  active && { backgroundColor: bg, borderColor: bg },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.typeText, active && { color: Colors.white }]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Customer Selector */}
        {type !== 'cash_sale' && (
          <Pressable
            onPress={() => setPickerOpen(true)}
            style={styles.customerCard}
            accessibilityRole="button"
            accessibilityLabel="Change customer"
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getInitials(customer?.name ?? 'C')}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldHint}>CUSTOMER</Text>
              <Text style={styles.customerName}>
                {customer?.name ?? 'Select customer'}
              </Text>
            </View>
            <ChevronDown size={20} color={Colors.inkSecondary} />
          </Pressable>
        )}

        {/* Item Note */}
        <View style={{ gap: 6 }}>
          <Text style={styles.fieldHint}>ITEM / NOTE</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Grocery, Tea, Milk"
            placeholderTextColor={Colors.inkMuted}
            style={styles.noteInput}
          />
        </View>
      </ScrollView>

      {/* Pinned Thumb-Zone Save Bar */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={handleSave}
          disabled={amount <= 0 || saving}
          android_ripple={{ color: Colors.primaryDeep }}
          style={[
            styles.saveBtn,
            (amount <= 0 || saving) && { opacity: 0.5 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Save transaction to khaata"
        >
          <CheckCircle2 size={20} color={Colors.gold} />
          <Text style={styles.saveText}>
            {saving ? 'Saving...' : `Save ${formatINR(amount)} to Khaata`}
          </Text>
        </Pressable>
      </View>

      {/* Disambiguation Sheet */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Select Customer</Text>
            <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 8 }}>
              {disambiguationList.map((c) => {
                const selected = c.id === customer?.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => {
                      setCustomer(c);
                      setPickerOpen(false);
                    }}
                    style={[styles.pickRow, selected && styles.pickRowActive]}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{getInitials(c.name)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.customerName}>{c.name}</Text>
                      <Text style={styles.pickMeta}>
                        {c.phone} · Due {formatINR(c.balance)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              onPress={() => setPickerOpen(false)}
              style={styles.closeSheetBtn}
            >
              <Text style={styles.closeSheetText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  backBtn: {
    width: Touch.min,
    height: Touch.min,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 18,
    color: Colors.ink,
  },
  warnBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  warnBadgeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11.5,
    color: Colors.goldInk,
  },
  content: {
    padding: Space.lg,
    gap: Space.lg,
    paddingBottom: 110,
  },
  quoteBox: {
    backgroundColor: Colors.surfaceTinted,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    borderLeftColor: Colors.gold,
    padding: Space.md + 2,
    gap: 6,
  },
  quoteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quoteTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  quoteTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    color: Colors.inkMuted,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  quoteBody: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14.5,
    lineHeight: 21,
    color: Colors.ink,
  },
  quoteInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    padding: 10,
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: Colors.ink,
    backgroundColor: Colors.bg,
  },
  reExtractBtn: {
    minHeight: 40,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reExtractText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  amountCard: {
    alignItems: 'center',
    paddingVertical: Space.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.bgGrouped,
    gap: 2,
  },
  amountLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: Colors.inkMuted,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rupee: {
    fontFamily: Fonts.displayBold,
    fontSize: 34,
    marginRight: 4,
  },
  amountInput: {
    fontFamily: Fonts.displayBold,
    fontSize: 44,
    lineHeight: 52,
    minWidth: 110,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  typeRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  typeBtn: {
    flex: 1,
    minHeight: Touch.min,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13.5,
    color: Colors.ink,
  },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md + 2,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    backgroundColor: Colors.surface,
    minHeight: 68,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15,
    color: Colors.goldInk,
  },
  fieldHint: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10.5,
    letterSpacing: 0.9,
    color: Colors.inkMuted,
  },
  customerName: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  noteInput: {
    minHeight: Touch.min,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceTinted,
    paddingHorizontal: Space.md,
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    color: Colors.ink,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
  },
  saveBtn: {
    minHeight: Touch.cta,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  saveText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.white,
  },
  backdrop: {
    flex: 1,
    backgroundColor: Colors.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Space.lg,
    gap: Space.md,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
  },
  sheetTitle: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 18,
    color: Colors.ink,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  pickRowActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  pickMeta: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  closeSheetBtn: {
    minHeight: Touch.min,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeSheetText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14.5,
    color: Colors.ink,
  },
});
