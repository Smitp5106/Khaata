import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Globe, Mic, ShieldCheck, Wifi } from 'lucide-react-native';
import { KhaataLogo } from '@/components/KhaataLogo';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import { Colors, Fonts, IconSize, Radius, Space, Touch } from '@/theme/tokens';
import type { LanguageCode } from '@/types/khaata';
import { formatINR } from '@/utils/format';

export default function ShopScreen() {
  const { settings, summary, customers, toggleOnlineMock, setLanguage, updateSetting } =
    useKhaataStore();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Shop</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Shop Identity with EXACT OLD LOGO */}
        <View style={styles.brandCard}>
          <KhaataLogo size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.shopName}>{settings.businessName}</Text>
            <Text style={styles.ownerName}>{settings.ownerName}</Text>
          </View>
          <View style={styles.onPhonePill}>
            <Text style={styles.onPhoneText}>On Phone</Text>
          </View>
        </View>

        {/* Quick Ledger Snapshot */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{customers.length}</Text>
            <Text style={styles.statLabel}>Customers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.primary }]}>
              {formatINR(summary.totalUdhaar)}
            </Text>
            <Text style={styles.statLabel}>Total Due</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={[styles.statValue, { color: Colors.warning }]}>
              {summary.pendingSyncCount}
            </Text>
            <Text style={styles.statLabel}>Waiting Sync</Text>
          </View>
        </View>

        {/* Language */}
        <Text style={styles.groupLabel}>VOICE LANGUAGE</Text>
        <View style={styles.groupCard}>
          <View style={styles.groupInner}>
            <View style={styles.rowTitleWrap}>
              <Globe size={18} color={Colors.primary} strokeWidth={IconSize.stroke} />
              <Text style={styles.rowTitle}>Preferred Language</Text>
            </View>
            <View style={styles.langRow}>
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'gu', label: 'ગુજરાતી' },
                  { code: 'hi', label: 'हिन्दी' },
                ] as const
              ).map((opt) => {
                const active = settings.preferredLanguage === opt.code;
                return (
                  <Pressable
                    key={opt.code}
                    onPress={() => setLanguage(opt.code as LanguageCode)}
                    style={[styles.langBtn, active && styles.langBtnActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.langText, active && styles.langTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Offline & Recording Preferences */}
        <Text style={styles.groupLabel}>PREFERENCES</Text>
        <View style={styles.groupCard}>
          <View style={styles.toggleRow}>
            <Wifi size={18} color={Colors.success} strokeWidth={IconSize.stroke} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Online Connection</Text>
              <Text style={styles.rowSub}>
                Switch off to test offline voice saving
              </Text>
            </View>
            <Switch
              value={settings.isOnlineMock}
              onValueChange={toggleOnlineMock}
              trackColor={{ false: Colors.divider, true: Colors.successSoft }}
              thumbColor={settings.isOnlineMock ? Colors.success : Colors.inkMuted}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.toggleRow}>
            <Mic size={18} color={Colors.primary} strokeWidth={IconSize.stroke} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Keep Voice Recordings</Text>
              <Text style={styles.rowSub}>
                Save original audio clips as proof on phone
              </Text>
            </View>
            <Switch
              value={settings.retainAudio}
              onValueChange={(val) => updateSetting('retainAudio', String(val))}
              trackColor={{ false: Colors.divider, true: Colors.primarySoft }}
              thumbColor={settings.retainAudio ? Colors.primary : Colors.inkMuted}
            />
          </View>
        </View>

        <View style={styles.privacyRow}>
          <ShieldCheck size={16} color={Colors.success} strokeWidth={IconSize.stroke} />
          <Text style={styles.privacyText}>
            Your ledger and audio notes are stored safely on this phone and work offline.
          </Text>
        </View>
      </ScrollView>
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
    paddingVertical: Space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  title: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 22,
    color: Colors.ink,
  },
  content: {
    padding: Space.lg,
    gap: Space.md,
    paddingBottom: Space.xxl,
  },
  brandCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    padding: Space.lg,
  },
  shopName: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 17,
    color: Colors.ink,
  },
  ownerName: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  onPhonePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.successSoft,
  },
  onPhoneText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.success,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    paddingVertical: Space.md,
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
    backgroundColor: Colors.divider,
  },
  statValue: {
    fontFamily: Fonts.displayBold,
    fontSize: 16.5,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 11.5,
    color: Colors.inkMuted,
  },
  groupLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    letterSpacing: 1,
    color: Colors.inkMuted,
    marginTop: Space.xs,
    marginBottom: -4,
    paddingHorizontal: 4,
  },
  groupCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: 'hidden',
  },
  groupInner: {
    padding: Space.lg,
    gap: Space.md,
  },
  rowTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
  },
  rowTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  rowSub: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: Colors.inkMuted,
    marginTop: 1,
  },
  langRow: {
    flexDirection: 'row',
    gap: Space.sm,
  },
  langBtn: {
    flex: 1,
    minHeight: Touch.min - 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: {
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  langText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  langTextActive: {
    color: Colors.goldInk,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md + 2,
    minHeight: 68,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.divider,
    marginLeft: Space.lg,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    paddingHorizontal: 4,
  },
  privacyText: {
    flex: 1,
    fontFamily: Fonts.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.inkMuted,
  },
});
