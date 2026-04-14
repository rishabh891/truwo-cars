/**
 * Single outreach thread — message timeline plus a manual reply composer
 * for when the seller wants to override truwo's auto-handling.
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { ActionComposer } from '@/components/workspace/ActionComposer';
import {
  SellerOutreach,
  fetchOutreachThread,
  maskPhone,
  pauseOutreachAi,
  resumeOutreachAi,
  sendOutreachMessage,
} from '@/features/seller/outreach';
import { colors, radius, spacing, text } from '@/theme';

export default function OutreachThreadScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id ?? '';

  const [thread, setThread] = useState<SellerOutreach | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const t = await fetchOutreachThread(id);
    setThread(t);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const onSend = async (raw: string) => {
    const msg = raw.trim();
    if (!msg || sending) return;
    setSending(true);
    const next = await sendOutreachMessage(id, msg);
    if (next) setThread(next);
    setSending(false);
  };

  const toggleAi = async () => {
    if (!thread) return;
    if (thread.ai_enabled) {
      await pauseOutreachAi(id);
    } else {
      await resumeOutreachAi(id);
    }
    await load();
  };

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="outreach thread"
        title={thread?.car_label ?? 'thread'}
        compact
      />

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.mint} />
        </View>
      ) : !thread ? (
        <View style={styles.loading}>
          <Text style={styles.error}>thread unavailable. pull back and try again.</Text>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backLabel}>back</Text>
          </Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={styles.thread}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>buyer</Text>
              <Text style={styles.metaValue}>{maskPhone(thread.buyer_phone)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>stage</Text>
              <Text style={styles.metaValue}>
                {(thread.conversation_stage ?? 'pending').replace(/_/g, ' ')}
              </Text>
            </View>
            <Pressable style={styles.toggle} onPress={toggleAi}>
              <Text style={styles.toggleLabel}>
                {thread.ai_enabled ? 'pause truwo ai' : 'resume truwo ai'}
              </Text>
            </Pressable>

            {(thread.messages ?? []).map((m, i) => (
              <View
                key={`${m.timestamp}-${i}`}
                style={[
                  styles.bubble,
                  m.direction === 'outbound' ? styles.outbound : styles.inbound,
                ]}
              >
                <Text style={styles.bubbleAuthor}>
                  {m.direction === 'outbound' ? (m.source === 'ai' ? 'truwo' : 'you') : 'buyer'}
                </Text>
                <Text style={styles.bubbleBody}>{m.content}</Text>
              </View>
            ))}
            {(thread.messages ?? []).length === 0 ? (
              <Text style={styles.empty}>no messages on this thread yet.</Text>
            ) : null}
          </ScrollView>

          <ActionComposer
            onSend={(text) => onSend(text)}
            placeholder="type a manual reply"
            disabled={sending}
          />
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[5] },
  error: {
    fontFamily: text.body.family,
    fontSize: text.body.size,
    color: colors.danger,
    textAlign: 'center',
  },
  backBtn: {
    marginTop: spacing[4],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 0,
  },
  backLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  thread: { padding: spacing[5], gap: spacing[3] },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  metaLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.ink,
  },
  toggle: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: colors.mint,
    borderRadius: 0,
    marginVertical: spacing[3],
  },
  toggleLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  bubble: {
    padding: spacing[3],
    borderRadius: 0,
    maxWidth: '88%',
    gap: spacing[1],
  },
  outbound: {
    alignSelf: 'flex-end',
    backgroundColor: colors.mintDim,
    borderWidth: 1,
    borderColor: colors.mint,
  },
  inbound: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleAuthor: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  bubbleBody: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.ink,
  },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
    textAlign: 'center',
    paddingVertical: spacing[5],
  },
});
