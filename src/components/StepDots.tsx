/**
 * Tiny progress indicator used in the auth flow — three dots, current
 * filled with mint, completed dots filled with ink, future dots ghosted.
 * Replaces the rigid "STEP 03" labels which felt jarring when a returning
 * user landed mid-flow without context.
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, text } from '@/theme';

interface Props {
  step: number; // 1-indexed
  total: number;
  label?: string;
}

export function StepDots({ step, total, label }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.dotsRow}>
        {Array.from({ length: total }).map((_, i) => {
          const idx = i + 1;
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <View
              key={i}
              style={[
                styles.dot,
                isDone && styles.dotDone,
                isCurrent && styles.dotCurrent,
              ]}
            />
          );
        })}
      </View>
      <Text style={styles.label}>{label ?? `${step} of ${total}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  dotsRow: { flexDirection: 'row', gap: 6 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.inkGhost,
  },
  dotDone: { backgroundColor: colors.inkSoft },
  dotCurrent: {
    backgroundColor: colors.mint,
    width: 22,
  },
  label: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
});
