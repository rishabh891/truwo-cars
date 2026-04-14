/**
 * Buyer workspace stack — plain Stack navigator so we can drill into
 * car/[id] while keeping custom headers in each screen.
 */
import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '@/theme';

export default function BuyerLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
        animation: 'slide_from_right',
      }}
    />
  );
}
