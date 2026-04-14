/**
 * Root layout.
 * - Loads the brand fonts (Pathway Extreme + JetBrains Mono).
 * - Holds the splash screen until fonts resolve.
 * - Wraps the app tree in the gesture handler root, safe area provider,
 *   and auth context.
 * - Declares the Stack navigator; we explicitly disable headers (screens
 *   render their own chrome).
 */
// MUST be first — installs DOMException shim before livekit-client loads.
import '@/lib/polyfills';

import React, { useEffect } from 'react';
import { registerGlobals } from '@livekit/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

// LiveKit needs WebRTC globals registered before any Room instance is created.
registerGlobals();
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { View, StyleSheet } from 'react-native';

import {
  PathwayExtreme_500Medium,
  PathwayExtreme_700Bold,
  useFonts as useDisplayFonts,
} from '@expo-google-fonts/pathway-extreme';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from '@expo-google-fonts/jetbrains-mono';

// Clash Display is hosted on Fontshare (not Google Fonts). We bundle the
// TTF files locally so the heading face matches the web app exactly.
const ClashDisplay_500Medium = require('../assets/fonts/ClashDisplay-Medium.ttf');
const ClashDisplay_600Semibold = require('../assets/fonts/ClashDisplay-Semibold.ttf');
const ClashDisplay_700Bold = require('../assets/fonts/ClashDisplay-Bold.ttf');

import { AuthProvider } from '@/hooks/useAuth';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* ignore — splash may already be hidden */
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useDisplayFonts({
    PathwayExtreme_500Medium,
    PathwayExtreme_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    ClashDisplay_500Medium,
    ClashDisplay_600Semibold,
    ClashDisplay_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return <View style={styles.loading} />;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.paper },
              animation: 'fade',
              gestureEnabled: true,
            }}
          />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  loading: { flex: 1, backgroundColor: colors.paper },
});
