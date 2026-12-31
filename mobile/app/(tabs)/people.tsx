import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCircle, Plus, Search, UserPlus } from 'lucide-react-native';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import { buildReminderMessage, openWhatsAppReminder } from '@/services/reminderService';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { Customer } from '@/types/khaata';
import { formatINR, formatRelativeTime, getInitials } from '@/utils/format';

interface PersonRowProps {
  item: Customer;
  onOpen: (id: string) => void;
  onRemind: (customer: Customer) => void;
}

const PersonRow = React.memo(function PersonRow({
  item,
  onOpen,
  onRemind,
}: PersonRowProps) {
  const isDue = item.balance > 0;
  return (
    <Pressable
      onPress={() => onOpen(item.id)}
      android_ripple={{ color: Colors.bgGrouped }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${isDue ? `due ${formatINR(item.balance)}` : 'settled'}`}
    >
      <View style={[styles.avatar, isDue ? styles.avatarDue : styles.avatarOk]}>
        <Text
          style={[
            styles.avatarText,
            { color: isDue ? Colors.primary : Colors.success },
          ]}
        >
          {getInitials(item.name)}
        </Text>
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.phone || 'No phone'} · {formatRelativeTime(item.lastActivityAt)}
        </Text>
      </View>

      <View style={styles.right}>
        <Text
          style={[
            styles.balance,
            { color: isDue ? Colors.primary : Colors.success },
          ]}
        >
          {formatINR(item.balance)}
        </Text>
        <Text
          style={[
            styles.statusLabel,
            { color: isDue ? Colors.primary : Colors.success },
          ]}
        >
          {isDue ? 'Due' : 'Settled'}
        </Text>
      </View>

      {isDue && (
        <Pressable
          onPress={() => onRemind(item)}
          style={styles.remindBtn}
          accessibilityRole="button"
          accessibilityLabel={`Send WhatsApp reminder to ${item.name}`}
        >
          <MessageCircle size={18} color={Colors.success} strokeWidth={IconSize.stroke} />
        </Pressable>
      )}
    </Pressable>
  );
});

export default function PeopleScreen() {
  const router = useRouter();
  const { customers, summary, settings, addCustomer } = useKhaataStore();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'due' | 'recent'>('due');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [aliases, setAliases] = useState('');
  const [nameError, setNameError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? customers.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            c.aliases.toLowerCase().includes(q)
        )
      : [...customers];

    if (sortBy === 'due') {
      list.sort((a, b) => b.balance - a.balance);
    } else {
      list.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
    }
    return list;
  }, [customers, query, sortBy]);

  const handleOpen = useCallback(
    (id: string) => router.push({ pathname: '/person/[id]', params: { id } } as never),
    [router]
  );

  const handleRemind = useCallback(
    async (customer: Customer) => {
      const msg = buildReminderMessage(
        customer,
        settings.businessName,
        settings.preferredLanguage
      );
      const ok = await openWhatsAppReminder(customer.phone, msg);
      if (!ok) {
        Alert.alert('WhatsApp Not Available', msg);
      }
    },
    [settings.businessName, settings.preferredLanguage]
  );

  const renderItem = useCallback(
    ({ item }: { item: Customer }) => (
      <PersonRow item={item} onOpen={handleOpen} onRemind={handleRemind} />
    ),
    [handleOpen, handleRemind]
  );

  const keyExtractor = useCallback((item: Customer) => item.id, []);

  const handleSaveCustomer = async () => {
    if (!name.trim()) {
      setNameError('Enter a customer name');
      return;
    }
    await addCustomer({ name, phone, aliases });
    setName('');
    setPhone('');
    setAliases('');
    setNameError('');
    setModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>People</Text>
          <Text style={styles.subtitle}>
            To collect:{' '}
            <Text style={styles.dueText}>{formatINR(summary.totalUdhaar)}</Text> ·{' '}
            {summary.dueCustomersCount} due
          </Text>
        </View>
        <Pressable
          onPress={() => setModalOpen(true)}
          style={styles.addBtn}
          accessibilityRole="button"
          accessibilityLabel="Add new customer"
        >
          <Plus size={18} color={Colors.white} strokeWidth={2.2} />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      <View style={styles.controls}>
        <View style={styles.searchBox}>
          <Search size={18} color={Colors.inkMuted} strokeWidth={IconSize.stroke} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, nickname, or phone"
            placeholderTextColor={Colors.inkMuted}
            style={styles.searchInput}
          />
        </View>
        <View style={styles.sortRow}>
          {(
            [
              { id: 'due', label: 'Highest Due' },
              { id: 'recent', label: 'Recent' },
            ] as const
          ).map((opt) => {
            const active = sortBy === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setSortBy(opt.id)}
                style={[styles.sortChip, active && styles.sortChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.sortText, active && styles.sortTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No matching customers.</Text>
          </View>
        }
      />

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Add Customer</Text>

            <View style={{ gap: 6 }}>
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (nameError) setNameError('');
                }}
                placeholder="Customer name"
                placeholderTextColor={Colors.inkMuted}
                style={styles.input}
              />
              {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
            </View>

            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Phone (+91 98765 43210)"
              placeholderTextColor={Colors.inkMuted}
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput
              value={aliases}
              onChangeText={setAliases}
              placeholder="Voice nickname (e.g. Ramesh, Dairy)"
              placeholderTextColor={Colors.inkMuted}
              style={styles.input}
            />

            <View style={styles.sheetActions}>
              <Pressable
                onPress={() => setModalOpen(false)}
                style={styles.cancelBtn}
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveCustomer}
                style={styles.saveBtn}
                accessibilityRole="button"
              >
                <UserPlus size={18} color={Colors.gold} />
                <Text style={styles.saveText}>Save Person</Text>
              </Pressable>
            </View>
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
    paddingVertical: Space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  title: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 22,
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12.5,
    color: Colors.inkSecondary,
  },
  dueText: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  addText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13.5,
    color: Colors.white,
  },
  controls: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    gap: Space.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    minHeight: Touch.min,
    paddingHorizontal: Space.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgGrouped,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.bodyRegular,
    fontSize: 14.5,
    color: Colors.ink,
  },
  sortRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  sortChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortChipActive: {
    backgroundColor: Colors.ink,
  },
  sortText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  sortTextActive: {
    color: Colors.white,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    gap: Space.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  rowPressed: {
    backgroundColor: Colors.bgGrouped,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarDue: {
    backgroundColor: Colors.primarySoft,
  },
  avatarOk: {
    backgroundColor: Colors.successSoft,
  },
  avatarText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15,
  },
  name: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  meta: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  right: {
    alignItems: 'flex-end',
  },
  balance: {
    fontFamily: Fonts.displayBold,
    fontSize: 15.5,
    fontVariant: ['tabular-nums'],
  },
  statusLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
  },
  remindBtn: {
    width: Touch.min - 4,
    height: Touch.min - 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    padding: Space.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    color: Colors.inkMuted,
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
    fontSize: 19,
    color: Colors.ink,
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
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.danger,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: Space.md,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    minHeight: Touch.cta,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  saveBtn: {
    flex: 1.5,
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
    fontSize: 15,
    color: Colors.white,
  },
});
