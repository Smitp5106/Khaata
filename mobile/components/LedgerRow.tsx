import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Clock, Mic } from 'lucide-react-native';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { Transaction } from '@/types/khaata';
import { formatINR, formatRelativeTime, getInitials } from '@/utils/format';

interface LedgerRowProps {
  item: Transaction;
  onPress: (item: Transaction) => void;
}

/**
 * Memoized FlatList ledger row (ag-kit mobile-performance.md).
 * Minimum 68dp height for fast one-handed tapping.
 */
export const LedgerRow = React.memo(function LedgerRow({ item, onPress }: LedgerRowProps) {
  const isPending = item.syncStatus !== 'committed';
  const isIn = item.type === 'payment_received' || item.type === 'cash_sale';

  const toneColor = isPending
    ? Colors.warning
    : isIn
      ? Colors.success
      : Colors.primary;
  const toneBg = isPending
    ? Colors.warningSoft
    : isIn
      ? Colors.successSoft
      : Colors.primarySoft;

  const statusText = isPending
    ? 'Saved offline'
    : item.type === 'credit_given'
      ? 'Udhaar'
      : item.type === 'cash_sale'
        ? 'Cash'
        : 'Received';

  return (
    <Pressable
      onPress={() => onPress(item)}
      android_ripple={{ color: Colors.bgGrouped }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${item.customerName}, ${statusText}, ${formatINR(item.amount)}`}
    >
      <View style={[styles.avatar, { backgroundColor: toneBg }]}>
        {isPending ? (
          <Mic size={18} color={toneColor} strokeWidth={IconSize.stroke} />
        ) : (
          <Text style={[styles.avatarText, { color: toneColor }]}>
            {getInitials(item.customerName)}
          </Text>
        )}
      </View>

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {item.customerName}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {isPending ? 'Waiting to sync' : item.itemNote} · {formatRelativeTime(item.createdAt)}
        </Text>
      </View>

      <View style={styles.trailing}>
        <Text style={[styles.amount, { color: toneColor }]}>
          {isIn ? '+' : ''}
          {formatINR(item.amount)}
        </Text>
        <View style={styles.statusLine}>
          {isPending ? (
            <Clock size={11} color={toneColor} strokeWidth={2} />
          ) : isIn ? (
            <ArrowDownLeft size={11} color={toneColor} strokeWidth={2.2} />
          ) : (
            <ArrowUpRight size={11} color={toneColor} strokeWidth={2.2} />
          )}
          <Text style={[styles.statusText, { color: toneColor }]}>{statusText}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
    gap: Space.md,
  },
  pressed: {
    backgroundColor: Colors.bgGrouped,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  meta: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12.5,
    color: Colors.inkMuted,
  },
  trailing: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    minWidth: Touch.min,
  },
  amount: {
    fontFamily: Fonts.displayBold,
    fontSize: 16,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  statusText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11.5,
  },
});
