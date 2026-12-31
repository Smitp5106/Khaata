import React from 'react';
import { Tabs } from 'expo-router';
import { BookOpen, MessageSquare, Store, Users } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Elevation, Fonts, IconSize } from '@/theme/tokens';

/**
 * Clean 4-tab bottom navigation (no hacky hidden tab placeholders).
 * Primary Voice CTA floats cleanly in the thumb arc on the main Ledger screen.
 */
export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.inkMuted,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.divider,
          height: 62 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
          ...Elevation.bar,
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.bodySemiBold,
          fontSize: 11.5,
          marginTop: 1,
        },
      }}
    >
      <Tabs.Screen
        name="ledger"
        options={{
          title: 'Ledger',
          tabBarIcon: ({ color }) => (
            <BookOpen size={IconSize.lg - 1} color={color} strokeWidth={IconSize.stroke} />
          ),
        }}
      />
      <Tabs.Screen
        name="people"
        options={{
          title: 'People',
          tabBarIcon: ({ color }) => (
            <Users size={IconSize.lg - 1} color={color} strokeWidth={IconSize.stroke} />
          ),
        }}
      />
      <Tabs.Screen
        name="remind"
        options={{
          title: 'Remind',
          tabBarIcon: ({ color }) => (
            <MessageSquare
              size={IconSize.lg - 1}
              color={color}
              strokeWidth={IconSize.stroke}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          title: 'Shop',
          tabBarIcon: ({ color }) => (
            <Store size={IconSize.lg - 1} color={color} strokeWidth={IconSize.stroke} />
          ),
        }}
      />
    </Tabs>
  );
}
