/**
 * Seller concierge — primary "AI" tab for sellers. Mirrors the buyer
 * concierge layout: header, tabs, optional active-listing context dock,
 * next-action card, conversation thread + composer, then a buyer-queue list
 * of the seller's listings.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { WorkspaceTabBar } from '@/components/workspace/WorkspaceTabBar';
import { ActionComposer } from '@/components/workspace/ActionComposer';
import { ThreadBubble } from '@/components/workspace/ThreadBubble';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { useAuth } from '@/hooks/useAuth';
import { useSellerThread } from '@/features/seller/useSellerThread';
import {
  fetchSellerListings,
  formatPrice,
} from '@/features/seller/listings';
import { useConciergeContext } from '@/features/seller/concierge-context';
import type { SellerListingSummary } from '@/features/seller/types';
import { colors, spacing, text } from '@/theme';

export default function SellerConciergeScreen() {
  const { user, loading } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [summaries, setSummaries] = useState<SellerListingSummary[]>([]);
  const scrollRef = useRef<ScrollView | null>(null);
  const { context, clearContext } = useConciergeContext();

  const { messages, send, thinking } = useSellerThread(user?.phone);

  // Route guards.
  useEffect(() => {
    if (loading) return;
    if (!user?.phone) {
      router.replace('/intro');
      return;
    }
    if (user.role !== 'seller') {
      router.replace(user.role === 'buyer' ? '/buyer' : '/role');
      return;
    }
    if (!user.onboarded) {
      router.replace('/onboarding/seller');
    }
  }, [loading, user?.phone, user?.role, user?.onboarded]);

  // Refresh seller listing snapshots whenever the screen regains focus so a
  // freshly published listing appears without a manual reload.
  useFocusEffect(
    React.useCallback(() => {
      let cancelled = false;
      if (user?.phone) {
        fetchSellerListings(user.phone).then((res) => {
          if (!cancelled) setSummaries(res);
        });
      }
      return () => {
        cancelled = true;
      };
    }, [user?.phone]),
  );

  const activeSummary = useMemo(() => {
    if (context?.kind === 'seller-listing') {
      return summaries.find((s) => s.listing_id === context.id) || null;
    }
    return summaries[0] || null;
  }, [context, summaries]);

  const nextActionTitle = activeSummary?.published
    ? (activeSummary.inquiry_count ?? 0) > 0
      ? 'answer the hottest buyer thread.'
      : 'keep the live listing warm.'
    : 'finish the listing and push it live.';

  const nextActionBody = activeSummary?.published
    ? (activeSummary.inquiry_count ?? 0) > 0
      ? `${activeSummary.inquiry_count} buyer thread${activeSummary.inquiry_count === 1 ? '' : 's'} sit on this listing. keep the active one loaded in concierge.`
      : 'no buyer thread is hot yet — sharper proof and tighter listing detail will move it.'
    : 'inspection, photos, and final review still sit between this draft and a live truwo listing.';

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="seller concierge"
        title="concierge."
        subtitle="active listing, buyer coordination, and publish state — one working thread."
        onProfile={() => setProfileOpen(true)}
      />

      <WorkspaceTabBar
        activeKey="concierge"
        tabs={[
          { key: 'concierge', label: 'concierge', onPress: () => {} },
          {
            key: 'listings',
            label: 'listings',
            onPress: () => router.push('/seller/listings'),
          },
        ]}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
        >
          {activeSummary ? (
            <View style={styles.contextDock}>
              <Text style={styles.contextLabel}>active listing</Text>
              <Text style={styles.contextTitle} numberOfLines={1}>
                {activeSummary.title || 'untitled listing'}
              </Text>
              <Text style={styles.contextMeta}>
                {formatPrice(activeSummary.truwo_price || activeSummary.asking_price)} ·{' '}
                {activeSummary.state || 'draft'} ·{' '}
                {activeSummary.inquiry_count ?? 0} buyer thread
                {(activeSummary.inquiry_count ?? 0) === 1 ? '' : 's'}
              </Text>
              <View style={styles.contextActions}>
                <Pressable
                  style={styles.primaryChip}
                  onPress={() => router.push(`/seller/listing/${activeSummary.listing_id}`)}
                >
                  <Text style={styles.primaryChipLabel}>review listing</Text>
                </Pressable>
                <Pressable
                  style={styles.ghostChip}
                  onPress={() => router.push('/seller/listings')}
                >
                  <Text style={styles.ghostChipLabel}>all listings</Text>
                </Pressable>
                {context?.kind === 'seller-listing' ? (
                  <Pressable style={styles.ghostChip} onPress={() => clearContext()}>
                    <Text style={styles.ghostChipLabel}>clear</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.nextAction}>
            <Text style={styles.nextActionEyebrow}>next move</Text>
            <Text style={styles.nextActionTitle}>{nextActionTitle}</Text>
            <Text style={styles.nextActionBody}>{nextActionBody}</Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() =>
                activeSummary
                  ? router.push(`/seller/listing/${activeSummary.listing_id}`)
                  : router.push('/onboarding/seller')
              }
            >
              <Text style={styles.primaryButtonLabel}>
                {activeSummary ? 'open listing' : 'start selling'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.shortcutsRow}>
            <Pressable
              style={styles.shortcut}
              onPress={() => router.push('/seller/outreach')}
            >
              <Text style={styles.shortcutLabel}>inquiries</Text>
            </Pressable>
            <Pressable
              style={styles.shortcut}
              onPress={() => router.push('/seller/listings')}
            >
              <Text style={styles.shortcutLabel}>listings</Text>
            </Pressable>
          </View>

          <Text style={styles.threadLabel}>seller conversation</Text>
          {messages.length === 0 ? (
            <Text style={styles.empty}>
              ask truwo about proof, price, buyers, or what is blocking publish.
            </Text>
          ) : null}
          {messages.map((m) => (
            <ThreadBubble
              key={m.id}
              role={m.role}
              body={m.text}
              footer={
                m.actions?.length ? (
                  <View style={styles.actionRow}>
                    {m.actions.map((a, idx) => (
                      <Pressable
                        key={`${m.id}-${idx}`}
                        style={styles.ghostChip}
                        onPress={() => {
                          if (a.path) router.push(a.path as never);
                        }}
                      >
                        <Text style={styles.ghostChipLabel}>{a.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null
              }
            />
          ))}
          {thinking ? (
            <ThreadBubble role="truwo" body="pulling the next move into place." />
          ) : null}

          <Text style={[styles.threadLabel, { marginTop: spacing[6] }]}>buyer queue</Text>
          {summaries.length === 0 ? (
            <Text style={styles.empty}>no listing snapshot yet. finish seller onboarding first.</Text>
          ) : (
            summaries.map((summary) => (
              <Pressable
                key={summary.listing_id}
                style={styles.listCard}
                onPress={() => router.push(`/seller/listing/${summary.listing_id}`)}
              >
                {summary.hero_photo ? (
                  <Image source={{ uri: summary.hero_photo }} style={styles.thumb} />
                ) : (
                  <View style={styles.thumbGhost}>
                    <Text style={styles.thumbGhostLabel}>
                      {(summary.model || 'car').toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.cardBody}>
                  <Text style={styles.cardKicker}>{summary.state || 'draft'}</Text>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {summary.title || 'untitled'}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {summary.inquiry_count ?? 0} inquiries · {summary.view_count ?? 0} views ·{' '}
                    {summary.inspection_status || 'inspection pending'}
                  </Text>
                </View>
                <Text style={styles.cardPrice}>
                  {formatPrice(summary.truwo_price || summary.asking_price)}
                </Text>
              </Pressable>
            ))
          )}
        </ScrollView>

        <ActionComposer
          onSend={(text) => send(text)}
          placeholder="ask truwo about proof, price, buyers"
          disabled={thinking}
        />
      </KeyboardAvoidingView>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  thread: { padding: spacing[5] },
  threadLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.48)',
    textTransform: 'uppercase',
    marginBottom: spacing[4],
  },
  empty: {
    fontFamily: text.body.family,
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.65)',
    marginBottom: spacing[4],
  },
  contextDock: {
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: spacing[5],
    gap: 11,
  },
  contextLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.48)',
    textTransform: 'uppercase',
  },
  contextTitle: {
    fontFamily: text.body.family,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  contextMeta: {
    fontFamily: text.body.family,
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(245,242,237,0.66)',
  },
  contextActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing[2],
  },
  nextAction: {
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: spacing[5],
    gap: 11,
  },
  nextActionEyebrow: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.48)',
    textTransform: 'uppercase',
  },
  nextActionTitle: {
    fontFamily: text.body.family,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.ink,
  },
  nextActionBody: {
    fontFamily: text.body.family,
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.66)',
  },
  primaryButton: {
    alignSelf: 'flex-start',
    marginTop: spacing[3],
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.ink,
    borderRadius: 0,
  },
  primaryButtonLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: '#111',
    textTransform: 'uppercase',
  },
  primaryChip: {
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.ink,
    borderRadius: 0,
  },
  primaryChipLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: '#111',
    textTransform: 'uppercase',
  },
  ghostChip: {
    paddingHorizontal: 14,
    minHeight: 38,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  ghostChipLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing[3],
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    backgroundColor: 'rgba(255,255,255,0.05)',
    gap: 14,
    marginBottom: spacing[3],
  },
  thumb: { width: 78, height: 78, borderRadius: 0, backgroundColor: '#111' },
  thumbGhost: {
    width: 78,
    height: 78,
    borderRadius: 0,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbGhostLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.2,
    color: 'rgba(245,242,237,0.25)',
    textTransform: 'uppercase',
  },
  cardBody: { flex: 1, gap: 4 },
  cardKicker: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.44)',
    textTransform: 'uppercase',
  },
  cardTitle: {
    fontFamily: text.body.family,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  cardMeta: {
    fontFamily: text.body.family,
    fontSize: 13,
    lineHeight: 19,
    color: 'rgba(245,242,237,0.62)',
  },
  cardPrice: {
    fontFamily: text.body.family,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: colors.ink,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing[4],
  },
  shortcut: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  shortcutLabel: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.74)',
    textTransform: 'uppercase',
  },
});
