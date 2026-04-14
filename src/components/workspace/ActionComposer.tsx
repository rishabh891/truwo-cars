/**
 * Input bar with a send button. Used at the bottom of buyer/seller thread
 * screens. Optional reply-bar slot for a quoted-car context preview.
 *
 * Uncontrolled by design: the text lives in local state so keystrokes
 * never re-render the parent screen. The parent only hears about the
 * final text on `onSend(text)`. This is what makes typing feel instant
 * on the buyer/seller concierge screens — re-rendering a ScrollView full
 * of ThreadBubbles / BuyerCarCards per keystroke was the old bottleneck.
 */
import React, { ReactNode, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, text } from '@/theme';

interface Props {
  /** Called with the current text when the user taps send. Composer clears
   *  itself automatically. */
  onSend: (text: string) => void;
  placeholder?: string;
  disabled?: boolean;
  quoted?: ReactNode;
}

export function ActionComposer({
  onSend,
  placeholder = 'ask truwo anything',
  disabled,
  quoted,
}: Props) {
  const [value, setValue] = useState('');
  const canSend = !disabled && value.trim().length > 0;

  const handleSend = () => {
    if (!canSend) return;
    const text = value.trim();
    setValue('');
    onSend(text);
  };

  return (
    <View style={styles.wrap}>
      {quoted}
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          style={styles.input}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          multiline
          editable={!disabled}
          blurOnSubmit={false}
        />
        <Pressable
          onPress={handleSend}
          disabled={!canSend}
          style={[styles.send, { opacity: canSend ? 1 : 0.4 }]}
        >
          <Ionicons name="arrow-up" size={20} color={colors.paper} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(245,242,237,0.08)',
    backgroundColor: colors.paper,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 140,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: colors.ink,
    fontFamily: text.body.family,
    fontSize: 16,
    fontWeight: '500',
  },
  send: {
    width: 44,
    height: 48,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
