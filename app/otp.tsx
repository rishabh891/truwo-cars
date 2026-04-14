/**
 * 4-digit OTP verification. Carries the phone number via search params,
 * manages resend cooldown, and routes to /role on success.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AuthFrame } from '@/components/AuthFrame';
import { AuthOtpInput } from '@/components/AuthOtpInput';
import { PrimaryButton } from '@/components/PrimaryButton';
import { sendOtp, verifyOtp } from '@/features/auth/api';
import { formatIndianPhone, toIndianE164 } from '@/features/auth/utils';
import { useAuth } from '@/hooks/useAuth';
import { colors, spacing, text } from '@/theme';

export default function OtpScreen() {
  const params = useLocalSearchParams<{ phone?: string; retry?: string }>();
  const phone = params.phone ?? '';
  const e164 = toIndianE164(phone);

  const { login } = useAuth();

  const [otp, setOtp] = useState<string[]>(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [cooldown, setCooldown] = useState<number>(params.retry === '1' ? 0 : 30);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 4) return;
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtp(e164, code);
      if (res.success && res.token) {
        await login(e164, res.token, res.user);
        setVerified(true);
        setTimeout(() => router.replace('/role'), 280);
      } else {
        setError(res.error ?? res.detail ?? 'invalid code. try again.');
        setOtp(['', '', '', '']);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'verification failed';
      setError(msg);
      setOtp(['', '', '', '']);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resendState === 'sending') return;
    setResendState('sending');
    try {
      await sendOtp(e164);
      setResendState('sent');
      setCooldown(30);
      setTimeout(() => setResendState('idle'), 2000);
    } catch {
      setResendState('idle');
      setError('could not resend. try again.');
    }
  };

  const allFilled = otp.every((c) => c.length > 0);

  return (
    <AuthFrame
      step={2}
      totalSteps={3}
      title="one more step."
      description={`code sent to ${formatIndianPhone(phone)}.`}
      onBack={() => router.replace({ pathname: '/login', params: { phone } })}
      footer={
        <PrimaryButton
          label={verified ? 'verified' : loading ? 'verifying…' : 'continue'}
          onPress={handleVerify}
          loading={loading}
          disabled={!allFilled || verified}
        />
      }
    >
      <AuthOtpInput value={otp} onChange={setOtp} disabled={loading} verified={verified} />

      <View style={styles.statusRow}>
        {error ? (
          <Text style={styles.error}>{error}</Text>
        ) : verified ? (
          <Text style={styles.success}>verified</Text>
        ) : loading ? (
          <Text style={styles.meta}>verifying</Text>
        ) : null}
      </View>

      <View style={styles.inlineRow}>
        <Pressable
          onPress={() => router.replace({ pathname: '/login', params: { phone } })}
          hitSlop={8}
          style={styles.inlineBtn}
        >
          <Text style={styles.inlineLabel}>edit num</Text>
        </Pressable>
        <Pressable
          onPress={handleResend}
          disabled={cooldown > 0 || resendState === 'sending'}
          hitSlop={8}
          style={[styles.inlineBtn, (cooldown > 0 || resendState === 'sending') && styles.disabled]}
        >
          <Text style={styles.inlineLabel}>
            {resendState === 'sending'
              ? 'sending'
              : resendState === 'sent'
                ? 'sent'
                : cooldown > 0
                  ? `resend ${cooldown}s`
                  : 'resend'}
          </Text>
        </Pressable>
      </View>
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  statusRow: { marginTop: spacing[4], minHeight: 20 },
  error: {
    fontFamily: text.body.family,
    fontSize: 12,
    lineHeight: 18,
    color: '#c4453c',
  },
  success: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.6,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  meta: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.3)',
    textTransform: 'uppercase',
  },
  inlineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: spacing[4],
  },
  inlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  inlineLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.38)',
    textTransform: 'uppercase',
  },
  disabled: { opacity: 0.38 },
});
