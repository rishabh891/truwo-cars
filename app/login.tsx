/**
 * Phone-number screen. Strips to 10 digits, submits as +91 E.164, and
 * routes to /otp with the normalized phone as a search param.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AuthFrame } from '@/components/AuthFrame';
import { PrimaryButton } from '@/components/PrimaryButton';
import { sendOtp } from '@/features/auth/api';
import { normalizeIndianPhone, toIndianE164 } from '@/features/auth/utils';
import { colors, spacing, text } from '@/theme';

export default function LoginScreen() {
  const params = useLocalSearchParams<{ phone?: string }>();
  const [phone, setPhone] = useState<string>(
    normalizeIndianPhone(params.phone ?? ''),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async () => {
    if (!phone) {
      setError('enter your phone number to continue.');
      return;
    }
    if (phone.length !== 10) {
      setError('enter a valid 10-digit mobile number.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendOtp(toIndianE164(phone));
      router.push({ pathname: '/otp', params: { phone } });
    } catch {
      // Still let the user proceed to OTP in retry mode; the server may
      // have sent it even if the response errored.
      router.push({ pathname: '/otp', params: { phone, retry: '1' } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame
      step={1}
      totalSteps={3}
      title="start here."
      description="one whatsapp otp. no spam, no dealer calls."
      onBack={() => router.replace('/intro')}
      footer={
        <PrimaryButton
          label={loading ? 'sending otp…' : 'get otp'}
          onPress={handleSubmit}
          loading={loading}
          disabled={phone.length === 0}
        />
      }
    >
      <View style={styles.fieldBlock}>
        <Text style={styles.fieldLabel}>mobile number</Text>
        <View style={styles.field}>
          <Text style={styles.prefix}>+91</Text>
          <TextInput
            value={phone}
            onChangeText={(v) => {
              setPhone(normalizeIndianPhone(v));
              if (error) setError('');
            }}
            placeholder="your 10-digit number"
            placeholderTextColor={colors.inkFaint}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={10}
            style={styles.input}
            autoFocus
            returnKeyType="send"
            onSubmitEditing={handleSubmit}
          />
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  fieldBlock: { gap: 12 },
  fieldLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.4)',
    textTransform: 'uppercase',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 18,
    height: 60,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.12)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  prefix: {
    fontFamily: text.meta.family,
    fontSize: 15,
    color: 'rgba(245,242,237,0.4)',
    letterSpacing: 0.3,
  },
  input: {
    flex: 1,
    color: colors.ink,
    fontFamily: text.body.family,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: 1,
    paddingVertical: 0,
  },
  error: {
    marginTop: spacing[1],
    fontFamily: text.body.family,
    fontSize: 12,
    lineHeight: 18,
    color: '#c4453c',
  },
});
