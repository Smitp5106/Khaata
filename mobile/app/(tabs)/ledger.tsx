import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Keyboard,
  Mic,
  RefreshCw,
  UserPlus,
} from 'lucide-react-native';
import { KhaataLogo } from '@/components/KhaataLogo';
import { LedgerRow } from '@/components/LedgerRow';
import { SoundBars } from '@/components/SoundBars';
import { TypeEntrySheet } from '@/components/TypeEntrySheet';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import {
  Colors,
  Elevation,
  Fonts,
  IconSize,
  Radius,
  Space,
  Touch,
} from '@/theme/tokens';
import type { Transaction } from '@/types/khaata';
import { formatINR } from '@/utils/format';

type FilterId = 'all' | 'credit_given' | 'payment_received' | 'pending';

export default function LedgerHomeScreen() {
  const router = useRouter();
  const {
    summary,
    transactions,
    customers,
    settings,
    isSyncing,
    refresh,
    syncNow,
    toggleOnlineMock,
    commitTransaction,
  } = useKhaataStore();

  const [filter, setFilter] = useState<FilterId>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);

  const liveOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(liveOpacity, {
              toValue: 0.35,
              duration: 900,
              useNativeDriver: true,
            }),
            Animated.timing(liveOpacity, {
              toValue: 1,
              duration: 900,
              useNativeDriver: true,
            }),
          ])
        );
        loop.start();
      })
      .catch(() => {});
    return () => loop?.stop();
  }, [liveOpacity]);

  const filtered = useMemo(() => {
    if (filter === 'all') return transactions;
    if (filter === 'pending') {
      return transactions.filter((t) => t.syncStatus !== 'committed');
    }
    return transactions.filter((t) => t.type === filter);
  }, [transactions, filter]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const handleSync = useCallback(async () => {
    if (!settings.isOnlineMock) {
      Alert.alert(
        'Offline Mode',
        'Tap the status pill at top to switch Online and sync saved entries.'
      );
      return;
    }
    const count = await syncNow();
    Alert.alert('Synced', count > 0 ? `${count} entry synced.` : 'All entries are synced.');
  }, [settings.isOnlineMock, syncNow]);

  const handleRowPress = useCallback(
    (item: Transaction) => {
      if (item.customerId) {
        router.push({ pathname: '/person/[id]', params: { id: item.customerId } } as never);
      }
    },
    [router]
  );

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <LedgerRow item={item} onPress={handleRowPress} />
    ),
    [handleRowPress]
  );

  const keyExtractor = useCallback((item: Transaction) => item.id, []);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    []
  );

  const listHeader = useMemo(
    () => (
      <View style={styles.headerBlock}>
        {/* Open Balance Hero — Clean Typography on Pure White */}
        <View style={styles.heroSection}>
          <View style={styles.heroTopRow}>
            <Text style={styles.heroEyebrow}>TODAY'S SALES</Text>
            <Text style={styles.heroDate}>{todayLabel}</Text>
          </View>
          <Text style={styles.heroValue}>{formatINR(summary.todaySales)}</Text>
          <Text style={styles.heroSub}>
            {summary.todayEntriesCount} entries recorded today
          </Text>

          {/* Compact Dual Balance Pills */}
          <View style={styles.pillPair}>
            <Pressable
              onPress={() => router.push('/(tabs)/people')}
              style={({ pressed }) => [
                styles.statPill,
                styles.statPillDue,
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`To collect ${formatINR(summary.totalUdhaar)}`}
            >
              <ArrowUpRight size={15} color={Colors.primary} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.statPillLabel}>To Collect</Text>
                <Text style={[styles.statPillValue, { color: Colors.primary }]}>
                  {formatINR(summary.totalUdhaar)}
                </Text>
              </View>
              <Text style={[styles.statPillCount, { color: Colors.primary }]}>
                {summary.dueCustomersCount} due
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFilter('payment_received')}
              style={({ pressed }) => [
                styles.statPill,
                styles.statPillIn,
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Received today ${formatINR(summary.paymentReceivedToday)}`}
            >
              <ArrowDownLeft size={15} color={Colors.success} strokeWidth={2.2} />
              <View style={{ flex: 1 }}>
                <Text style={styles.statPillLabel}>Received</Text>
                <Text style={[styles.statPillValue, { color: Colors.success }]}>
                  {formatINR(summary.paymentReceivedToday)}
                </Text>
              </View>
              <Text style={[styles.statPillCount, { color: Colors.success }]}>
                {summary.paymentsTodayCount}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Quick Actions Strip */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => setTypeOpen(true)}
            style={({ pressed }) => [styles.quickBtn, pressed && styles.pressedBg]}
            accessibilityRole="button"
          >
            <Keyboard size={18} color={Colors.ink} strokeWidth={IconSize.stroke} />
            <Text style={styles.quickLabel}>Type Entry</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/people')}
            style={({ pressed }) => [styles.quickBtn, pressed && styles.pressedBg]}
            accessibilityRole="button"
          >
            <UserPlus size={18} color={Colors.ink} strokeWidth={IconSize.stroke} />
            <Text style={styles.quickLabel}>People</Text>
          </Pressable>

          <Pressable
            onPress={handleSync}
            style={({ pressed }) => [
              styles.quickBtn,
              summary.pendingSyncCount > 0 && styles.quickBtnWarn,
              pressed && styles.pressedBg,
            ]}
            accessibilityRole="button"
          >
            <RefreshCw
              size={18}
              color={summary.pendingSyncCount > 0 ? Colors.warning : Colors.ink}
              strokeWidth={IconSize.stroke}
            />
            <Text
              style={[
                styles.quickLabel,
                summary.pendingSyncCount > 0 && { color: Colors.warning },
              ]}
            >
              {isSyncing
                ? 'Syncing...'
                : summary.pendingSyncCount > 0
                  ? `Sync (${summary.pendingSyncCount})`
                  : 'Synced'}
            </Text>
          </Pressable>
        </View>

        {/* Filter Bar */}
        <View style={styles.filterSection}>
          <Text style={styles.listHeading}>Entries</Text>
          <View style={styles.filterChips}>
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'credit_given', label: 'Udhaar' },
                { id: 'payment_received', label: 'Paid' },
                { id: 'pending', label: `Offline (${summary.pendingSyncCount})` },
              ] as const
            ).map((chip) => {
              const active = filter === chip.id;
              return (
                <Pressable
                  key={chip.id}
                  onPress={() => setFilter(chip.id)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    ),
    [
      todayLabel,
      summary,
      filter,
      isSyncing,
      handleSync,
      router,
    ]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Sticky Minimal Top Bar with EXACT OLD LOGO */}
      <View style={styles.topBar}>
        <View style={styles.brandGroup}>
          <KhaataLogo size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.shopName} numberOfLines={1}>
              {settings.businessName}
            </Text>
            <Pressable
              onPress={toggleOnlineMock}
              hitSlop={10}
              style={styles.statusRow}
              accessibilityRole="button"
              accessibilityLabel="Toggle online or offline mode"
            >
              <Animated.View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: settings.isOnlineMock
                      ? Colors.success
                      : Colors.warning,
                    opacity: liveOpacity,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color: settings.isOnlineMock ? Colors.success : Colors.warning,
                  },
                ]}
              >
                {settings.isOnlineMock ? 'Online' : 'Offline Mode'}
              </Text>
              <Text style={styles.greetingSep}>·</Text>
              <Text style={styles.greetingText}>Kem Cho</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={handleSync}
          style={({ pressed }) => [styles.bellBtn, pressed && styles.pressedBg]}
          accessibilityRole="button"
          accessibilityLabel="Pending offline sync alerts"
        >
          <Bell size={21} color={Colors.ink} strokeWidth={IconSize.stroke} />
          {summary.pendingSyncCount > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>{summary.pendingSyncCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Virtualized Transaction FlatList (ag-kit mobile-performance.md) */}
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No entries here yet</Text>
            <Text style={styles.emptySub}>
              Tap the red Speak button below to add your first entry.
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      />

      {/* Thumb-Zone Primary Floating Voice CTA (Fitts' Law — easy one-hand reach) */}
      <View style={styles.thumbDock} pointerEvents="box-none">
        <Pressable
          onPress={() => router.push('/speak')}
          android_ripple={{ color: Colors.primaryDeep }}
          style={({ pressed }) => [
            styles.voiceBar,
            pressed && styles.voiceBarPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Speak to record a transaction"
        >
          <View style={styles.micBadge}>
            <Mic size={22} color={Colors.gold} strokeWidth={2.2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.voiceTitle}>Bolkar Likho</Text>
            <Text style={styles.voiceSub}>Gujarati · Hindi · English</Text>
          </View>
          <SoundBars count={4} maxHeight={20} tone="light" />
        </Pressable>
      </View>

      <TypeEntrySheet
        visible={typeOpen}
        customers={customers}
        onClose={() => setTypeOpen(false)}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    backgroundColor: Colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
    gap: Space.md,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    flex: 1,
  },
  shopName: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16.5,
    lineHeight: 21,
    color: Colors.ink,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  greetingSep: {
    color: Colors.inkMuted,
    fontSize: 12,
  },
  greetingText: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  bellBtn: {
    width: Touch.min,
    height: Touch.min,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.white,
  },

  /* List Header */
  headerBlock: {
    backgroundColor: Colors.bg,
  },
  heroSection: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.xl,
    paddingBottom: Space.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroEyebrow: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    color: Colors.inkMuted,
  },
  heroDate: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.inkMuted,
  },
  heroValue: {
    fontFamily: Fonts.displayBold,
    fontSize: 40,
    lineHeight: 46,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
    marginTop: 4,
  },
  heroSub: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 13,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  pillPair: {
    flexDirection: 'row',
    gap: Space.sm + 2,
    marginTop: Space.lg,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: Space.md,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
    minHeight: 58,
  },
  statPillDue: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
  },
  statPillIn: {
    backgroundColor: Colors.successSoft,
    borderColor: Colors.successBorder,
  },
  statPillLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.inkSecondary,
  },
  statPillValue: {
    fontFamily: Fonts.displayBold,
    fontSize: 16,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  statPillCount: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },

  quickRow: {
    flexDirection: 'row',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    paddingBottom: Space.lg,
    borderBottomWidth: 6,
    borderBottomColor: Colors.bgGrouped,
  },
  quickBtn: {
    flex: 1,
    minHeight: Touch.min,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgGrouped,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  quickBtnWarn: {
    backgroundColor: Colors.warningSoft,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
  },
  quickLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12.5,
    color: Colors.ink,
  },

  filterSection: {
    paddingHorizontal: Space.lg,
    paddingTop: Space.lg,
    paddingBottom: Space.sm,
    gap: Space.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  listHeading: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  filterChips: {
    flexDirection: 'row',
    gap: Space.sm,
    paddingBottom: Space.xs,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 13,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  chipTextActive: {
    color: Colors.white,
  },

  listContent: {
    paddingBottom: 96,
  },
  emptyBox: {
    padding: Space.xxl,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 16,
    color: Colors.ink,
  },
  emptySub: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 13.5,
    color: Colors.inkMuted,
    textAlign: 'center',
  },

  /* Thumb-Zone Primary Floating Voice Dock */
  thumbDock: {
    position: 'absolute',
    left: Space.lg,
    right: Space.lg,
    bottom: Space.md,
  },
  voiceBar: {
    minHeight: Touch.voiceFab,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: Space.lg,
    gap: Space.md,
    ...Elevation.floating,
  },
  voiceBarPressed: {
    backgroundColor: Colors.primaryDeep,
  },
  micBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryDeep,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTitle: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15.5,
    lineHeight: 19,
    color: Colors.white,
  },
  voiceSub: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.85)',
  },

  pressedFade: {
    opacity: 0.78,
  },
  pressedBg: {
    opacity: 0.72,
  },
});
