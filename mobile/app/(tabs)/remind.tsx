import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalLink, MessageCircle } from 'lucide-react-native';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import { buildReminderMessage, openWhatsAppReminder } from '@/services/reminderService';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { Customer, LanguageCode } from '@/types/khaata';
import { formatINR } from '@/utils/format';

export default function RemindScreen() {
  const { customers, settings } = useKhaataStore();
  const [lang, setLang] = useState<LanguageCode>(settings.preferredLanguage);

  const dueCustomers = useMemo(
    () => customers.filter((c) => c.balance > 0),
    [customers]
  );

  const handleSend = useCallback(
    async (c: Customer, msg: string) => {
      const ok = await openWhatsAppReminder(c.phone, msg);
      if (!ok) {
        Alert.alert('WhatsApp Not Installed', msg);
      }
    },
    []
  );

  const renderItem = useCallback(
    ({ item }: { item: Customer }) => {
      const message = buildReminderMessage(item, settings.businessName, lang);
      return (
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.phone}>{item.phone || 'No phone number'}</Text>
            </View>
            <View style={styles.dueBadge}>
              <Text style={styles.dueText}>{formatINR(item.balance)}</Text>
            </View>
          </View>

          <View style={styles.msgBox}>
            <MessageCircle
              size={15}
              color={Colors.success}
              strokeWidth={IconSize.stroke}
              style={{ marginTop: 2 }}
            />
            <Text style={styles.msgText}>{message}</Text>
          </View>

          <Pressable
            onPress={() => handleSend(item, message)}
            android_ripple={{ color: Colors.primaryDeep }}
            style={({ pressed }) => [styles.sendBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel={`Open WhatsApp for ${item.name}`}
          >
            <ExternalLink size={16} color={Colors.gold} strokeWidth={2.2} />
            <Text style={styles.sendText}>Send on WhatsApp</Text>
          </Pressable>
        </View>
      );
    },
    [settings.businessName, lang, handleSend]
  );

  const keyExtractor = useCallback((item: Customer) => item.id, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Reminders</Text>
        <Text style={styles.subtitle}>You review every message before sending</Text>

        <View style={styles.langRow}>
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'gu', label: 'ગુજરાતી' },
              { code: 'hi', label: 'हिन्दी' },
            ] as const
          ).map((opt) => {
            const active = lang === opt.code;
            return (
              <Pressable
                key={opt.code}
                onPress={() => setLang(opt.code)}
                style={[styles.langBtn, active && styles.langBtnActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.langLabel, active && styles.langLabelActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={dueCustomers}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No pending udhaar balances!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bgGrouped,
  },
  header: {
    backgroundColor: Colors.bg,
    paddingHorizontal: Space.lg,
    paddingTop: Space.md,
    paddingBottom: Space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
    gap: 4,
  },
  title: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 22,
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12.5,
    color: Colors.inkMuted,
  },
  langRow: {
    flexDirection: 'row',
    gap: Space.sm,
    marginTop: Space.sm,
  },
  langBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: {
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  langLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12.5,
    color: Colors.inkSecondary,
  },
  langLabelActive: {
    color: Colors.goldInk,
  },
  listContent: {
    padding: Space.lg,
    gap: Space.md,
    paddingBottom: Space.xxl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    padding: Space.lg,
    gap: Space.md,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
  },
  name: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  phone: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12.5,
    color: Colors.inkMuted,
  },
  dueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
  },
  dueText: {
    fontFamily: Fonts.displayBold,
    fontSize: 14,
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  msgBox: {
    flexDirection: 'row',
    gap: Space.sm,
    padding: Space.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceTinted,
    borderLeftWidth: 3,
    borderLeftColor: Colors.success,
  },
  msgText: {
    flex: 1,
    fontFamily: Fonts.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: Colors.ink,
  },
  sendBtn: {
    minHeight: Touch.min,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  sendText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14.5,
    color: Colors.white,
  },
  empty: {
    padding: Space.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14.5,
    color: Colors.inkMuted,
  },
});
