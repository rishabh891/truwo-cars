/**
 * Shared layout for auth-flow screens. Mirrors the web app's
 * `AuthFlow.module.css`:
 *   Topbar (3-col grid): [back ←] [TRUWO brand] [right label]
 *   Body:   step label → title → description → children
 *   Footer: sharp-edged primary button
 */
import React, { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, text } from '@/theme';

interface Props {
  stepLabel?: string;
  step?: number;
  totalSteps?: number;
  rightLabel?: string;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
}

function formatStepLabel(step?: number, totalSteps?: number, stepLabel?: string) {
  if (stepLabel) return stepLabel;
  if (step && totalSteps) {
    return `step ${String(step).padStart(2, '0')}`;
  }
  return null;
}

export function AuthFrame({
  stepLabel,
  step,
  totalSteps,
  rightLabel,
  title,
  description,
  children,
  footer,
  onBack,
}: Props) {
  const resolvedStep = formatStepLabel(step, totalSteps, stepLabel);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topbar}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={16} style={styles.topbarBack}>
              <Text style={styles.backArrow}>←</Text>
            </Pressable>
          ) : null}
          <Text style={styles.brand}>TRUWO</Text>
          {rightLabel ? (
            <Text style={[styles.rightLabel, styles.topbarRight]}>
              {rightLabel}
            </Text>
          ) : null}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          {resolvedStep ? <Text style={styles.stepLabel}>{resolvedStep}</Text> : null}
          <Text style={styles.title}>{title}</Text>
          {description ? <Text style={styles.description}>{description}</Text> : null}
          <View style={styles.content}>{children}</View>
        </ScrollView>

        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  topbar: {
    height: 56,
    paddingHorizontal: spacing[5],
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(245,242,237,0.06)',
  },
  topbarBack: {
    position: 'absolute',
    left: spacing[5],
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  topbarRight: {
    position: 'absolute',
    right: spacing[5],
    top: 0,
    bottom: 0,
    textAlignVertical: 'center',
  },
  backArrow: {
    fontFamily: text.meta.family,
    fontSize: 20,
    color: 'rgba(245,242,237,0.6)',
    lineHeight: 20,
  },
  brand: {
    alignSelf: 'center',
    fontFamily: text.label.family,
    fontSize: 13,
    letterSpacing: 1.2,
    color: colors.ink,
  },
  rightLabel: {
    fontFamily: text.label.family,
    fontSize: 9,
    color: 'rgba(245,242,237,0.32)',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  body: {
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 32,
  },
  stepLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    color: 'rgba(245,242,237,0.3)',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 14,
    fontFamily: text.title.family,
    fontSize: 44,
    lineHeight: 42,
    color: colors.ink,
    letterSpacing: -1.3,
  },
  description: {
    marginTop: 20,
    fontFamily: text.body.family,
    fontSize: 14,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.38)',
    maxWidth: 320,
  },
  content: { marginTop: 32 },
  footer: {
    paddingHorizontal: 28,
    paddingTop: spacing[3],
    paddingBottom: spacing[4],
    gap: 10,
  },
});
