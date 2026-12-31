import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Colors, Fonts, Radius, Space, Touch } from '@/theme/tokens';
import type { Customer, TransactionType } from '@/types/khaata';

interface TypeEntrySheetProps {
  visible: boolean;
  customers: Customer[];
  defaultCustomerId?: string | null;
  defaultType?: TransactionType;
  onClose: () => void;
  onSubmit: (input: {
    customerId: string | null;
    customerName: string;
    amount: number;
    itemNote: string;
    type: TransactionType;
  }) => Promise<void>;
}

export function TypeEntrySheet({
  visible,
  customers,
  defaultCustomerId = null,
  defaultType = 'credit_given',
  onClose,
  onSubmit,
}: TypeEntrySheetProps) {
  const [customerId, setCustomerId] = useState<string | null>(
    defaultCustomerId ?? customers[0]?.id ?? null
  );
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [type, setType] = useState<TransactionType>(defaultType);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedCustomer =
    customers.find((c) => c.id === customerId) ?? customers[0] ?? null;

  const handleSave = async () => {
    const amount = Number(amountText);
    if (!amount || amount <= 0) {
      setError('Enter an amount greater than ₹0');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        customerId: type === 'cash_sale' ? null : selectedCustomer?.id ?? null,
        customerName:
          type === 'cash_sale'
            ? 'Walk-in Cash Sale'
            : selectedCustomer?.name ?? 'Customer',
        amount,
        itemNote: note.trim() || 'Shop entry',
        type,
      });
      setAmountText('');
      setNote('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>New Entry</Text>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close entry sheet"
            >
              <X size={20} color={Colors.ink} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* Entry type pills */}
            <View style={styles.typeRow}>
              {(
                [
                  { id: 'credit_given', label: 'Udhaar' },
                  { id: 'payment_received', label: 'Received' },
                  { id: 'cash_sale', label: 'Cash Sale' },
                ] as const
              ).map((opt) => {
                const active = type === opt.id;
                const activeBg =
                  opt.id === 'credit_given' ? Colors.primary : Colors.success;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setType(opt.id)}
                    style={[
                      styles.typeBtn,
                      active && { backgroundColor: activeBg, borderColor: activeBg },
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

            {/* Amount */}
            <View style={styles.field}>
              <Text style={styles.label}>Amount (₹)</Text>
              <TextInput
                value={amountText}
                onChangeText={(t) => {
                  setAmountText(t);
                  if (error) setError('');
                }}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={Colors.inkMuted}
                style={styles.amountInput}
                autoFocus
              />
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>

            {/* Customer picker */}
            {type !== 'cash_sale' && (
              <View style={styles.field}>
                <Text style={styles.label}>Customer</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chips}
                >
                  {customers.map((c) => {
                    const active = c.id === (selectedCustomer?.id ?? null);
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setCustomerId(c.id)}
                        style={[styles.chip, active && styles.chipActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {c.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Item note */}
            <View style={styles.field}>
              <Text style={styles.label}>Item / Note (optional)</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Milk, Oil, Tea, Bill"
                placeholderTextColor={Colors.inkMuted}
                style={styles.input}
              />
            </View>

            {/* Thumb-zone primary Save CTA */}
            <Pressable
              onPress={handleSave}
              disabled={saving}
              android_ripple={{ color: Colors.primaryDeep }}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.saveBtnPressed,
                saving && { opacity: 0.6 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Save transaction"
            >
              <Check size={20} color={Colors.gold} strokeWidth={2.5} />
              <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Entry'}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: Colors.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Space.lg,
    paddingTop: Space.sm,
    paddingBottom: Space.xl,
    maxHeight: '88%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    marginBottom: Space.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Space.md,
  },
  title: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 19,
    color: Colors.ink,
  },
  closeBtn: {
    width: Touch.min,
    height: Touch.min,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: Space.lg,
    paddingBottom: Space.md,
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
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13.5,
    color: Colors.ink,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12.5,
    color: Colors.inkSecondary,
  },
  amountInput: {
    minHeight: 58,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceTinted,
    paddingHorizontal: Space.lg,
    fontFamily: Fonts.displayBold,
    fontSize: 28,
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.danger,
  },
  chips: {
    gap: Space.sm,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.goldSoft,
    borderColor: Colors.gold,
  },
  chipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13.5,
    color: Colors.ink,
  },
  chipTextActive: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.goldInk,
  },
  input: {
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
  saveBtn: {
    minHeight: Touch.cta,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    marginTop: Space.xs,
  },
  saveBtnPressed: {
    backgroundColor: Colors.primaryDeep,
  },
  saveText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.white,
  },
});
