/**
 * Message bubble for buyer/seller threads.
 * User messages align right (soft light fill); truwo messages align left
 * (dark surface). Thin mono "you / truwo" label sits above each bubble.
 */
import React, { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, spacing, text } from '@/theme';

interface Props {
  role: 'user' | 'truwo';
  children?: ReactNode;
  body?: string;
  footer?: ReactNode;
  style?: ViewStyle;
}

function ThreadBubbleInner({ role, children, body, footer, style }: Props) {
  const isUser = role === 'user';
  return (
    <View style={[styles.wrap, isUser && styles.wrapUser, style]}>
      <Text style={[styles.meta, isUser && styles.metaUser]}>
        {isUser ? 'you' : 'truwo'}
      </Text>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleTruwo]}>
        {body ? <Text style={styles.body}>{body}</Text> : null}
        {children}
      </View>
      {footer}
    </View>
  );
}

// Memoized so keystrokes in the composer don't trigger a rebuild of every
// bubble in the thread. Body/role/style are stable for past messages.
export const ThreadBubble = React.memo(ThreadBubbleInner);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'flex-start',
    marginBottom: 11,
    maxWidth: '91%',
  },
  wrapUser: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  meta: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.45)',
    textTransform: 'uppercase',
    marginBottom: spacing[1],
  },
  metaUser: { color: 'rgba(245,242,237,0.56)' },
  bubble: {
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: 0,
  },
  bubbleTruwo: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(245,242,237,0.08)',
  },
  bubbleUser: {
    backgroundColor: 'rgba(245,242,237,0.08)',
    borderColor: 'rgba(245,242,237,0.1)',
  },
  body: {
    fontFamily: text.body.family,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    color: colors.ink,
  },
});
