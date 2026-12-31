import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';
import { Colors } from '@/theme/tokens';

interface KhaataLogoProps {
  size?: number;
  style?: ViewStyle;
}

/**
 * Renders the original KHAATA crimson logo cleanly masked to hide outer dark corners.
 */
export const KhaataLogo = React.memo(function KhaataLogo({
  size = 44,
  style,
}: KhaataLogoProps) {
  const borderRadius = Math.round(size * 0.24);
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="Khaata logo"
    >
      <Image
        source={require('@/assets/khaata-logo.png')}
        style={{
          width: size * 1.18,
          height: size * 1.18,
        }}
        resizeMode="cover"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    backgroundColor: Colors.primary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
