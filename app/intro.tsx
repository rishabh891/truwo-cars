/**
 * Intro screen — brand introduction. Tap anywhere to continue to login.
 * Staggered fade-in for the orb, wordmark, tagline, and tap hint.
 */
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

export default function IntroScreen() {
  const { user } = useAuth();

  const onContinue = () => {
    // Dispatch to wherever this user belongs. New users go to login;
    // returning users with a token but no role skip straight to /role
    // so the intro stays useful as the universal entry point.
    if (!user) return router.push('/login');
    if (!user.role) return router.push('/role');
    if (!user.onboarded) {
      return router.push(
        user.role === 'seller' ? '/onboarding/seller' : '/onboarding/buyer',
      );
    }
    return router.push(user.role === 'seller' ? '/seller' : '/buyer');
  };

  const orbFade = useSharedValue(0);
  const wordFade = useSharedValue(0);
  const wordShift = useSharedValue(14);
  const tagFade = useSharedValue(0);
  const tagShift = useSharedValue(10);
  const hintFade = useSharedValue(0);

  useEffect(() => {
    const easing = Easing.bezier(0.16, 1, 0.3, 1);
    orbFade.value = withDelay(60, withTiming(1, { duration: 600, easing }));
    wordFade.value = withDelay(260, withTiming(1, { duration: 600, easing }));
    wordShift.value = withDelay(260, withTiming(0, { duration: 600, easing }));
    tagFade.value = withDelay(480, withTiming(1, { duration: 600, easing }));
    tagShift.value = withDelay(480, withTiming(0, { duration: 600, easing }));
    hintFade.value = withDelay(900, withTiming(1, { duration: 600, easing }));
  }, [orbFade, wordFade, wordShift, tagFade, tagShift, hintFade]);

  const orbStyle = useAnimatedStyle(() => ({ opacity: orbFade.value }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordFade.value,
    transform: [{ translateY: wordShift.value }],
  }));
  const tagStyle = useAnimatedStyle(() => ({
    opacity: tagFade.value,
    transform: [{ translateY: tagShift.value }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: hintFade.value }));

  return (
    <Pressable style={styles.root} onPress={onContinue}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Animated.View style={orbStyle}>
            <TruwoOrb size={140} state="idle" chrome="none" />
          </Animated.View>

          <Animated.Text style={[styles.wordmark, wordStyle]}>
            truwo<Text style={styles.wordmarkDot}>.</Text>
          </Animated.Text>

          <Animated.Text style={[styles.tagline, tagStyle]}>
            your AI car broker.{'\n'}no commission. no games.
          </Animated.Text>
        </View>

        <Animated.Text style={[styles.hint, hintStyle]}>
          tap anywhere to continue
        </Animated.Text>
      </SafeAreaView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[5],
    gap: spacing[5],
  },
  wordmark: {
    fontFamily: text.heading.family,
    fontSize: 52,
    lineHeight: 52,
    fontWeight: '600',
    color: colors.ink,
    letterSpacing: -2,
    marginTop: 44,
    textAlign: 'center',
  },
  wordmarkDot: { color: colors.mint },
  tagline: {
    marginTop: 18,
    fontFamily: text.body.family,
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.36)',
    textAlign: 'center',
    maxWidth: 260,
    letterSpacing: -0.1,
  },
  hint: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    fontFamily: text.hint.family,
    fontSize: 9,
    letterSpacing: 1.5,
    color: 'rgba(245,242,237,0.18)',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
});
