/**
 * 4-slot OTP input. Digit-only, auto-advances, backspace in empty slot jumps
 * to the previous. Supports paste by filling all slots at once.
 */
import React, { useRef } from 'react';
import {
  NativeSyntheticEvent,
  StyleSheet,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';
import { colors, text } from '@/theme';

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  verified?: boolean;
  length?: number;
}

export function AuthOtpInput({
  value,
  onChange,
  disabled,
  verified,
  length = 4,
}: Props) {
  const refs = useRef<Array<TextInput | null>>([]);

  const handleChangeDigit = (idx: number, raw: string) => {
    const digits = raw.replace(/\D+/g, '');
    if (!digits.length) {
      const next = [...value];
      next[idx] = '';
      onChange(next);
      return;
    }
    // Paste support — may receive multiple digits at once.
    if (digits.length > 1) {
      const next = [...value];
      for (let i = 0; i < digits.length && idx + i < length; i++) {
        next[idx + i] = digits[i];
      }
      onChange(next);
      const nextIdx = Math.min(idx + digits.length, length - 1);
      refs.current[nextIdx]?.focus();
      return;
    }
    const next = [...value];
    next[idx] = digits;
    onChange(next);
    if (idx < length - 1) refs.current[idx + 1]?.focus();
  };

  const handleKeyPress = (
    idx: number,
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !value[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
      const next = [...value];
      next[idx - 1] = '';
      onChange(next);
    }
  };

  return (
    <View style={styles.row}>
      {Array.from({ length }).map((_, idx) => {
        const char = value[idx] ?? '';
        return (
          <TextInput
            key={idx}
            ref={(el) => {
              refs.current[idx] = el;
            }}
            value={char}
            onChangeText={(v) => handleChangeDigit(idx, v)}
            onKeyPress={(e) => handleKeyPress(idx, e)}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={idx === 0 ? length : 1}
            editable={!disabled}
            textContentType="oneTimeCode"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            autoFocus={idx === 0}
            selectTextOnFocus
            style={[
              styles.slot,
              verified && styles.slotVerified,
              !!char && !verified && styles.slotFilled,
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  slot: {
    width: 64,
    height: 72,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    color: colors.ink,
    textAlign: 'center',
    fontFamily: text.display.family,
    fontSize: 28,
    fontWeight: '700',
  },
  slotFilled: { borderColor: 'rgba(245,242,237,0.2)' },
  slotVerified: {
    borderColor: 'rgba(126,206,176,0.4)',
    backgroundColor: 'rgba(126,206,176,0.05)',
  },
});
