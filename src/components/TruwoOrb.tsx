/**
 * TruwoOrb — the brand signature.
 *
 * The web version uses @paper-design/shaders-react to draw a dithered sphere
 * via WebGL. That's not portable to React Native without Skia, so we ship a
 * visually-close approximation: an SVG radial-gradient sphere with a soft
 * mint rim, breathing on a Reanimated scale loop. States pulse the rim
 * opacity + scale amplitude.
 *
 * Props mirror the web component so call sites stay identical.
 */
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '@/theme';

export type OrbVoiceState = 'idle' | 'processing' | 'listening' | 'speaking';
export type OrbChrome = 'boxed' | 'soft' | 'none';

interface Props {
  size?: number;
  state?: OrbVoiceState;
  chrome?: OrbChrome;
  inverted?: boolean;
  style?: ViewStyle;
}

const STATE_SCALE: Record<OrbVoiceState, number> = {
  idle: 1.0,
  processing: 1.015,
  listening: 1.035,
  speaking: 1.05,
};

const STATE_SPEED: Record<OrbVoiceState, number> = {
  idle: 5200,
  processing: 2200,
  listening: 1400,
  speaking: 900,
};

const STATE_GLOW: Record<OrbVoiceState, number> = {
  idle: 0.18,
  processing: 0.28,
  listening: 0.45,
  speaking: 0.55,
};

export function TruwoOrb({
  size = 64,
  state = 'idle',
  chrome = 'boxed',
  inverted = false,
  style,
}: Props) {
  const scale = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(scale);
    const target = STATE_SCALE[state];
    const duration = STATE_SPEED[state];
    scale.value = withRepeat(
      withTiming(target, { duration, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );
    return () => cancelAnimation(scale);
  }, [state, scale]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const color = inverted ? '#111111' : colors.ink;
  const rimColor = colors.mint;
  const glow = STATE_GLOW[state];

  const innerSize = chrome === 'none' ? size : Math.round(size * 0.86);
  const padding = Math.max(4, Math.round((size - innerSize) / 2));

  const containerStyle: ViewStyle | undefined = useMemo(() => {
    if (chrome === 'none') return undefined;
    return {
      width: size,
      height: size,
      padding,
      borderRadius: size / 2,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: rimColor,
      shadowOpacity: glow,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 0 },
      elevation: 6,
    };
  }, [chrome, size, padding, glow, rimColor]);

  return (
    <View style={[containerStyle, style]}>
      <Animated.View style={[{ width: innerSize, height: innerSize }, animated]}>
        <Svg width={innerSize} height={innerSize} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="orbCore" cx="38%" cy="34%" r="70%">
              <Stop offset="0%" stopColor={color} stopOpacity={0.98} />
              <Stop offset="55%" stopColor={color} stopOpacity={0.55} />
              <Stop offset="100%" stopColor={color} stopOpacity={0.06} />
            </RadialGradient>
            <RadialGradient id="orbRim" cx="50%" cy="50%" r="50%">
              <Stop offset="80%" stopColor={rimColor} stopOpacity={0} />
              <Stop offset="100%" stopColor={rimColor} stopOpacity={glow} />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="48" fill="url(#orbCore)" />
          <Circle cx="50" cy="50" r="48" fill="url(#orbRim)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

export default TruwoOrb;

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _unused = StyleSheet.create({}); // keep import stable for tree-shaking
