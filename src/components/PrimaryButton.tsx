/**
 * High-contrast ink-on-paper primary button. Matches the `.primaryButton`
 * spec from AuthFlow.module.css — 56px tall, full-width by default, disabled
 * state at 38% opacity.
 */
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { colors, spacing, text } from '@/theme';

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'ghost' | 'mint';
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  style,
  fullWidth = true,
}: Props) {
  const isDisabled = disabled || loading;

  const palette = {
    primary: {
      bg: colors.ink,
      fg: colors.paper,
      border: colors.ink,
    },
    mint: {
      bg: colors.mint,
      fg: colors.paper,
      border: colors.mint,
    },
    ghost: {
      bg: 'transparent',
      fg: colors.ink,
      border: colors.borderStrong,
    },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.full,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.38 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      <View style={styles.inner}>
        {loading ? (
          <ActivityIndicator color={palette.fg} />
        ) : (
          <Text style={[styles.label, { color: palette.fg }]}>{label}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: 0,
    borderWidth: 1,
    paddingHorizontal: spacing[5],
    justifyContent: 'center',
  },
  full: { alignSelf: 'stretch' },
  inner: { alignItems: 'center', justifyContent: 'center' },
  label: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 2,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
