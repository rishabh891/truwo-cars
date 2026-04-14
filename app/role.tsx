/**
 * Role picker — buyer or seller. Sets role in auth context, routes to the
 * relevant onboarding flow.
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AuthFrame } from '@/components/AuthFrame';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/hooks/useAuth';
import { UserRole } from '@/features/auth/api';
import { colors, text } from '@/theme';

interface RoleOption {
  role: UserRole;
  eyebrow: string;
  title: string;
  description: string;
}

const OPTIONS: RoleOption[] = [
  {
    role: 'buyer',
    eyebrow: 'buy',
    title: 'buy a better car',
    description:
      'AI searches, inspects, and negotiates for you. no pressure, no games.',
  },
  {
    role: 'seller',
    eyebrow: 'sell',
    title: 'sell for a better price',
    description:
      'AI handles pricing, listing, and buyer outreach. you just approve.',
  },
];

export default function RoleScreen() {
  const { setRole } = useAuth();
  const [selected, setSelected] = useState<UserRole | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleContinue = async () => {
    if (!selected) return;
    setSubmitting(true);
    await setRole(selected);
    router.replace(selected === 'buyer' ? '/onboarding/buyer' : '/onboarding/seller');
  };

  return (
    <AuthFrame
      step={3}
      totalSteps={3}
      title="buy or sell?"
      description="pick your side. we shape the entire experience around it."
      onBack={() => router.back()}
      footer={
        <PrimaryButton
          label="continue"
          onPress={handleContinue}
          disabled={!selected}
          loading={submitting}
        />
      }
    >
      <View style={styles.stack}>
        {OPTIONS.map((opt) => {
          const active = selected === opt.role;
          const muted = selected !== null && !active;
          return (
            <Pressable
              key={opt.role}
              onPress={() => setSelected(opt.role)}
              style={[
                styles.card,
                muted && styles.cardMuted,
                active && styles.cardActive,
              ]}
            >
              <Text style={[styles.eyebrow, active && styles.eyebrowActive]}>
                {opt.eyebrow}
              </Text>
              <Text style={[styles.title, active && styles.titleActive]}>
                {opt.title}
              </Text>
              <Text
                style={[styles.description, active && styles.descriptionActive]}
              >
                {opt.description}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  card: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.02)',
    gap: 10,
  },
  cardMuted: { opacity: 0.28 },
  cardActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  eyebrow: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.32)',
    textTransform: 'uppercase',
  },
  eyebrowActive: { color: 'rgba(17,17,17,0.5)' },
  title: {
    fontFamily: text.body.family,
    fontSize: 24,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -1,
    color: colors.ink,
  },
  titleActive: { color: '#111' },
  description: {
    marginTop: 2,
    fontFamily: text.body.family,
    fontSize: 13,
    lineHeight: 21,
    color: 'rgba(245,242,237,0.4)',
  },
  descriptionActive: { color: 'rgba(17,17,17,0.58)' },
});
