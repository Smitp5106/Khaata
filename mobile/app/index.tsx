import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KhaataLogo } from '@/components/KhaataLogo';
import { SoundBars } from '@/components/SoundBars';
import { Colors, Elevation, Fonts, Radius, Space } from '@/theme/tokens';

export default function SplashScreen() {
  const router = useRouter();
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced) {
          fade.setValue(1);
          scale.setValue(1);
          return;
        }
        Animated.parallel([
          Animated.timing(fade, {
            toValue: 1,
            duration: 380,
            useNativeDriver: true,
          }),
          Animated.spring(scale, {
            toValue: 1,
            friction: 7,
            tension: 65,
            useNativeDriver: true,
          }),
        ]).start();
      })
      .catch(() => {
        fade.setValue(1);
        scale.setValue(1);
      });

    const timer = setTimeout(() => {
      router.replace('/(tabs)/ledger');
    }, 1500);
    return () => clearTimeout(timer);
  }, [router, fade, scale]);

  return (
    <SafeAreaView style={styles.safe}>
      <Pressable
        style={styles.container}
        onPress={() => router.replace('/(tabs)/ledger')}
        accessibilityRole="button"
        accessibilityLabel="Enter Khaata"
      >
        <View style={styles.topAccent}>
          <View style={styles.accentRed} />
          <View style={styles.accentGold} />
        </View>

        <Animated.View
          style={[
            styles.center,
            { opacity: fade, transform: [{ scale }] },
          ]}
        >
          <View style={styles.logoShadow}>
            <KhaataLogo size={128} />
          </View>
          <Text style={styles.title}>KHAATA</Text>
          <Text style={styles.tagline}>Bolkar hisaab likho.</Text>
          <View style={styles.barsWrap}>
            <SoundBars active count={5} maxHeight={26} />
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <View style={styles.langPill}>
            <Text style={styles.langText}>English</Text>
            <View style={styles.dot} />
            <Text style={styles.langText}>ગુજરાતી</Text>
            <View style={styles.dot} />
            <Text style={styles.langText}>हिन्दी</Text>
          </View>
          <Text style={styles.offlineHint}>Works offline · Saved on your phone</Text>
        </View>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Space.xxl,
  },
  topAccent: {
    flexDirection: 'row',
    width: '100%',
    height: 4,
  },
  accentRed: {
    flex: 3,
    backgroundColor: Colors.primary,
  },
  accentGold: {
    flex: 1,
    backgroundColor: Colors.gold,
  },
  center: {
    alignItems: 'center',
    gap: Space.sm,
  },
  logoShadow: {
    borderRadius: 32,
    backgroundColor: Colors.white,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    marginBottom: Space.sm,
    ...Elevation.subtle,
  },
  title: {
    fontFamily: Fonts.displayBold,
    fontSize: 32,
    lineHeight: 38,
    color: Colors.ink,
    letterSpacing: 1.5,
  },
  tagline: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    color: Colors.primary,
  },
  barsWrap: {
    marginTop: Space.md,
  },
  footer: {
    alignItems: 'center',
    gap: Space.sm,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.sm,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  langText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12.5,
    color: Colors.inkSecondary,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gold,
  },
  offlineHint: {
    fontFamily: Fonts.bodyRegular,
    fontSize: 12,
    color: Colors.inkMuted,
  },
});
