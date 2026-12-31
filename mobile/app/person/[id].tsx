import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, MessageSquare, Phone, Plus } from 'lucide-react-native';
import { LedgerRow } from '@/components/LedgerRow';
import { TypeEntrySheet } from '@/components/TypeEntrySheet';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import { buildReminderMessage, openWhatsAppReminder } from '@/services/reminderService';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { Transaction } from '@/types/khaata';
import { formatINR, getInitials } from '@/utils/format';

export default function PersonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { customers, transactions, settings, commitTransaction } = useKhaataStore();
  const [entryOpen, setEntryOpen] = useState(false);

  const customer = useMemo(
    () => customers.find((c) => c.id === id),
    [customers, id]
  );

  const history = useMemo(
    () => transactions.filter((t) => t.customerId === id),
    [transactions, id]
  );

  const noopPress = useCallback(() => {}, []);

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => <LedgerRow item={item} onPress={noopPress} />,
    [noopPress]
  );

  const keyExtractor = useCallback((item: Transaction) => item.id, []);

  if (!customer) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={Colors.ink} />
          </Pressable>
          <Text style={styles.title}>Account Not Found</Text>
          <View style={{ width: Touch.min }} />
        </View>
      </SafeAreaView>
    );
  }

  const isDue = customer.balance > 0;

  const handleRemind = async () => {
    const msg = buildReminderMessage(
      customer,
      settings.businessName,
      settings.preferredLanguage
    );
    const ok = await openWhatsAppReminder(customer.phone, msg);
    if (!ok) {
      Alert.alert('WhatsApp Not Available', msg);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={Colors.ink} strokeWidth={IconSize.stroke} />
        </Pressable>
        <Text style={styles.title}>Account</Text>
        <View style={{ width: Touch.min }} />
      </View>

      <FlatList
        data={history}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerCard}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(customer.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{customer.name}</Text>
                <View style={styles.phoneRow}>
                  <Phone size={12} color={Colors.inkMuted} />
                  <Text style={styles.phone}>{customer.phone || 'No phone'}</Text>
                </View>
              </View>
            </View>

            <View style={[styles.balanceBanner, isDue ? styles.dueBg : styles.okBg]}>
              <Text style={styles.balanceLabel}>
                {isDue ? 'OUTSTANDING UDHAAR' : 'BALANCE SETTLED'}
              </Text>
              <Text
                style={[
                  styles.balanceAmount,
                  { color: isDue ? Colors.primary : Colors.success },
                ]}
              >
                {formatINR(customer.balance)}
              </Text>
            </View>

            <View style={styles.actionRow}>
              <Pressable
                onPress={() => setEntryOpen(true)}
                style={styles.payBtn}
                accessibilityRole="button"
              >
                <Plus size={18} color={Colors.white} />
                <Text style={styles.payText}>Add Entry</Text>
              </Pressable>

              {isDue && (
                <Pressable
                  onPress={handleRemind}
                  style={styles.remindBtn}
                  accessibilityRole="button"
                >
                  <MessageSquare size={18} color={Colors.success} />
                  <Text style={styles.remindText}>Remind</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.historyTitle}>History ({history.length})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No entries yet for this customer.</Text>
          </View>
        }
      />

      <TypeEntrySheet
        visible={entryOpen}
        customers={customers}
        defaultCustomerId={customer.id}
        defaultType={isDue ? 'payment_received' : 'credit_given'}
        onClose={() => setEntryOpen(false)}
        onSubmit={async (input) => {
          await commitTransaction({
            ...input,
            transcript: null,
            audioUri: null,
            audioDurationSec: 0,
            confidenceScore: 1,
          });
        }}
      />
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
  headerCard: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.lg,
    gap: Space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.displayBold,
    fontSize: 18,
    color: Colors.goldInk,
  },
  name: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 19,
    color: Colors.ink,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  phone: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 13,
    color: Colors.inkMuted,
  },
  balanceBanner: {
    borderRadius: Radius.lg,
    padding: Space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dueBg: {
    backgroundColor: Colors.primarySoft,
  },
  okBg: {
    backgroundColor: Colors.successSoft,
  },
  balanceLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Colors.inkSecondary,
  },
  balanceAmount: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    gap: Space.sm + 2,
  },
  payBtn: {
    flex: 1,
    minHeight: Touch.min,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  payText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14.5,
    color: Colors.white,
  },
  remindBtn: {
    flex: 1,
    minHeight: Touch.min,
    borderRadius: Radius.md,
    backgroundColor: Colors.successSoft,
    borderWidth: 1,
    borderColor: Colors.successBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  remindText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14.5,
    color: Colors.success,
  },
  historyTitle: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15.5,
    color: Colors.ink,
    marginTop: Space.xs,
    paddingBottom: Space.sm,
  },
  empty: {
    padding: Space.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 14,
    color: Colors.inkMuted,
  },
});
