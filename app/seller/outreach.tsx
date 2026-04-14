/**
 * Seller outreach inbox — concurrent buyer/seller inquiry threads, plus a
 * "needs approval" lane for AI-drafted visit confirmations.
 *
 * Mirrors the web `/outreach` page, collapsed into two sub-tabs:
 *   • inbox       → all open threads, status-coloured
 *   • approvals   → AI drafts waiting on the seller's call
 */
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import {
  PendingApproval,
  SellerOutreach,
  approveVisit,
  fetchOutreachInbox,
  fetchPendingApprovals,
  maskPhone,
  rejectVisit,
} from '@/features/seller/outreach';
import { colors, radius, spacing, text } from '@/theme';

type Tab = 'inbox' | 'approvals';

export default function SellerOutreachScreen() {
  const [tab, setTab] = useState<Tab>('inbox');
  const [profileOpen, setProfileOpen] = useState(false);

  const [threads, setThreads] = useState<SellerOutreach[]>([]);
  const [approvals, setApprovals] = useState<PendingApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [t, a] = await Promise.all([fetchOutreachInbox(), fetchPendingApprovals()]);
    setThreads(t);
    setApprovals(a);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onApprove = async (id: string) => {
    await approveVisit(id);
    await load();
  };
  const onReject = async (id: string) => {
    await rejectVisit(id);
    await load();
  };

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="outreach"
        title="inquiries."
        subtitle="all buyer threads on your listings, with truwo handling the warm-up."
        onProfile={() => setProfileOpen(true)}
      />

      <View style={styles.tabRow}>
        {(['inbox', 'approvals'] as Tab[]).map((key) => {
          const active = key === tab;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {key === 'approvals' && approvals.length > 0
                  ? `${key} · ${approvals.length}`
                  : key}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.mint}
          />
        }
      >
        {loading ? (
          <ActivityIndicator color={colors.mint} style={{ marginTop: spacing[6] }} />
        ) : tab === 'inbox' ? (
          threads.length === 0 ? (
            <Empty text="no buyer threads yet. published listings collect inquiries here." />
          ) : (
            threads.map((t) => <ThreadCard key={t.id} thread={t} />)
          )
        ) : approvals.length === 0 ? (
          <Empty text="no drafts waiting on you. truwo only pings here when a visit needs your call." />
        ) : (
          approvals.map((a) => (
            <ApprovalCard
              key={a.outreach_id}
              approval={a}
              onApprove={() => onApprove(a.outreach_id)}
              onReject={() => onReject(a.outreach_id)}
            />
          ))
        )}
      </ScrollView>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

function ThreadCard({ thread }: { thread: SellerOutreach }) {
  const last = thread.messages?.[thread.messages.length - 1];
  const stage = thread.conversation_stage?.replace(/_/g, ' ') ?? 'pending';
  return (
    <Pressable
      style={styles.card}
      onPress={() => router.push(`/seller/outreach/${thread.id}` as never)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardKicker}>{stage}</Text>
        <Text style={styles.cardStatus}>{thread.status}</Text>
      </View>
      <Text style={styles.cardTitle} numberOfLines={1}>
        {thread.car_label ?? `listing ${thread.car_id?.slice(0, 6)}`}
      </Text>
      <Text style={styles.cardMeta}>{maskPhone(thread.buyer_phone ?? thread.seller_phone)}</Text>
      {last ? (
        <Text style={styles.cardPreview} numberOfLines={2}>
          {last.direction === 'inbound' ? '↘ ' : '↗ '}
          {last.content}
        </Text>
      ) : (
        <Text style={styles.cardPreview}>no messages yet.</Text>
      )}
    </Pressable>
  );
}

function ApprovalCard({
  approval,
  onApprove,
  onReject,
}: {
  approval: PendingApproval;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <View style={[styles.card, styles.approvalCard]}>
      <Text style={styles.cardKicker}>visit draft</Text>
      <Text style={styles.cardTitle}>{approval.car_label}</Text>
      <Text style={styles.cardMeta}>
        {[approval.visit_date, approval.visit_time, approval.visit_location]
          .filter(Boolean)
          .join(' · ') || 'no slot proposed'}
      </Text>
      {approval.draft_reply ? (
        <View style={styles.draftBlock}>
          <Text style={styles.draftLabel}>truwo's draft</Text>
          <Text style={styles.draftBody}>{approval.draft_reply}</Text>
        </View>
      ) : null}
      <View style={styles.actions}>
        <Pressable style={[styles.actionBtn, styles.approve]} onPress={onApprove}>
          <Text style={styles.approveLabel}>approve</Text>
        </Pressable>
        <Pressable style={[styles.actionBtn, styles.reject]} onPress={onReject}>
          <Text style={styles.rejectLabel}>reject</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Empty({ text: body }: { text: string }) {
  return <Text style={styles.empty}>{body}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[3],
    gap: spacing[2],
  },
  tab: {
    flex: 1,
    paddingVertical: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.surfaceStrong,
    borderColor: colors.ink,
  },
  tabLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  tabLabelActive: { color: colors.ink },
  content: { padding: spacing[5], paddingBottom: spacing[8] },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.inkSoft,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    padding: spacing[4],
    backgroundColor: colors.surface,
    marginBottom: spacing[3],
    gap: spacing[2],
  },
  approvalCard: { borderColor: colors.mint, backgroundColor: colors.mintDim },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardKicker: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  cardStatus: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  cardTitle: {
    fontFamily: text.bodyLg.family,
    fontSize: text.bodyLg.size,
    color: colors.ink,
  },
  cardMeta: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkSoft,
  },
  cardPreview: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.ink,
    marginTop: spacing[2],
  },
  draftBlock: {
    borderLeftWidth: 2,
    borderLeftColor: colors.mint,
    paddingLeft: spacing[3],
    marginTop: spacing[2],
    gap: 2,
  },
  draftLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  draftBody: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.ink,
    lineHeight: text.bodySm.lineHeight,
  },
  actions: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[3] },
  actionBtn: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: 0,
    alignItems: 'center',
    borderWidth: 1,
  },
  approve: { backgroundColor: colors.mint, borderColor: colors.mint },
  approveLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.paper,
    textTransform: 'uppercase',
  },
  reject: { borderColor: colors.borderStrong },
  rejectLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkSoft,
    textTransform: 'uppercase',
  },
});
