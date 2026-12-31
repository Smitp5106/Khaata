import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { Colors, Radius } from '@/theme/tokens';

interface SoundBarsProps {
  active?: boolean;
  count?: number;
  maxHeight?: number;
  tone?: 'brand' | 'light';
}

const BASE_SCALES = [0.42, 0.78, 1.0, 0.62, 0.9, 0.55, 0.82];

/**
 * GPU-only 60fps waveform using transform: scaleY with useNativeDriver: true
 * (follows ag-kit mobile-performance.md animation rules).
 */
export const SoundBars = React.memo(function SoundBars({
  active = false,
  count = 5,
  maxHeight = 28,
  tone = 'brand',
}: SoundBarsProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const scales = useRef(
    Array.from(
      { length: count },
      (_, i) => new Animated.Value(BASE_SCALES[i % BASE_SCALES.length])
    )
  ).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!active || reduceMotion) {
      scales.forEach((v, i) => v.setValue(BASE_SCALES[i % BASE_SCALES.length]));
      return;
    }

    const loops = scales.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, {
            toValue: 0.28 + ((i * 29) % 45) / 100,
            duration: 240 + (i % 3) * 85,
            useNativeDriver: true,
          }),
          Animated.timing(v, {
            toValue: 0.96 - ((i * 17) % 30) / 100,
            duration: 240 + (i % 4) * 75,
            useNativeDriver: true,
          }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [active, reduceMotion, scales]);

  return (
    <View style={[styles.row, { height: maxHeight }]} accessible={false}>
      {scales.map((scaleY, i) => {
        const barColor =
          tone === 'light'
            ? i % 2 === 0
              ? Colors.gold
              : Colors.white
            : i % 2 === 0
              ? Colors.gold
              : Colors.primary;
        return (
          <Animated.View
            key={i}
            style={[
              styles.bar,
              {
                height: maxHeight,
                width: tone === 'light' ? 3 : 4,
                backgroundColor: barColor,
                transform: [{ scaleY }],
              },
            ]}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bar: {
    borderRadius: Radius.full,
  },
});
