/**
 * Branded cold-start splash. Always shows the orb + wordmark for a beat
 * (~800 ms) before routing — a returning user gets visual continuity
 * instead of a blank loading flash, and a partially-onboarded user gets
 * brand context before landing inside the auth flow.
 *
 * Routing logic:
 *   no user                    → /intro          (full first-run flow)
 *   user but no role           → /intro          (so /role doesn't appear cold)
 *   user + role, not onboarded → /onboarding/{role}
 *   fully set up               → /buyer or /seller
 */
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { TruwoOrb } from '@/components/TruwoOrb';
import { useAuth } from '@/hooks/useAuth';
import { colors, spacing, text } from '@/theme';

const MIN_HOLD_MS = 800;

export default function Index() {
  const { user, loading } = useAuth();

  const orbFade = useSharedValue(0);
  const wordFade = useSharedValue(0);
  const wordShift = useSharedValue(10);

  useEffect(() => {
    const easing = Easing.bezier(0.16, 1, 0.3, 1);
    orbFade.value = withTiming(1, { duration: 500, easing });
    wordFade.value = withDelay(180, withTiming(1, { duration: 500, easing }));
    wordShift.value = withDelay(180, withTiming(0, { duration: 500, easing }));
  }, [orbFade, wordFade, wordShift]);

  useEffect(() => {
    if (loading) return;
    const start = Date.now();
    const route = () => {
      if (!user) return router.replace('/intro');
      if (!user.role) return router.replace('/intro');
      if (!user.onboarded) {
        return router.replace(
          user.role === 'seller' ? '/onboarding/seller' : '/onboarding/buyer',
        );
      }
      return router.replace(user.role === 'seller' ? '/seller' : '/buyer');
    };
    const elapsed = Date.now() - start;
    const wait = Math.max(0, MIN_HOLD_MS - elapsed);
    const t = setTimeout(route, wait);
    return () => clearTimeout(t);
  }, [user, loading]);

  const orbStyle = useAnimatedStyle(() => ({ opacity: orbFade.value }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordFade.value,
    transform: [{ translateY: wordShift.value }],
  }));

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Animated.View style={orbStyle}>
            <TruwoOrb size={120} state="idle" chrome="none" />
          </Animated.View>
          <Animated.Text style={[styles.wordmark, wordStyle]}>
            truwo<Text style={styles.wordmarkDot}>.</Text>
          </Animated.Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[5],
  },
  wordmark: {
    fontFamily: text.display.family,
    fontSize: 42,
    lineHeight: 46,
    color: colors.ink,
    letterSpacing: -0.8,
  },
  wordmarkDot: { color: colors.mint },
});
