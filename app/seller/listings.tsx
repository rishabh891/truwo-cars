/**
 * Seller listings tab — collection view of every listing tied to this
 * seller, grouped under one roof (no separate inbox concept).
 */
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { WorkspaceTabBar } from '@/components/workspace/WorkspaceTabBar';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { useAuth } from '@/hooks/useAuth';
import { fetchSellerListings, formatPrice } from '@/features/seller/listings';
import type { SellerListingSummary } from '@/features/seller/types';
import { colors, radius, spacing, text } from '@/theme';

export default function SellerListingsScreen() {
  const { user, loading } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [summaries, setSummaries] = useState<SellerListingSummary[]>([]);

  useEffect(() => {
    if (loading) return;
    if (!user?.phone) {
      router.replace('/intro');
      return;
    }
    if (user.role !== 'seller') {
      router.replace(user.role === 'buyer' ? '/buyer' : '/role');
    }
  }, [loading, user?.phone, user?.role]);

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

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="seller listings"
        title="listings."
        subtitle="my listings, active inquiries, and listing status — all in one collection."
        onProfile={() => setProfileOpen(true)}
      />

      <WorkspaceTabBar
        activeKey="listings"
        tabs={[
          {
            key: 'concierge',
            label: 'concierge',
            onPress: () => router.replace('/seller'),
          },
          { key: 'listings', label: 'listings', onPress: () => {} },
        ]}
      />

      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.sectionLabel}>my listings</Text>
        {summaries.length === 0 ? (
          <Text style={styles.empty}>no seller listings found yet.</Text>
        ) : (
          summaries.map((summary) => (
            <Pressable
              key={summary.listing_id}
              style={styles.card}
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
                <Text style={styles.cardKicker}>
                  {summary.published ? 'live listing' : 'draft listing'}
                </Text>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {summary.title || 'untitled'}
                </Text>
                <Text style={styles.cardMeta}>
                  {summary.inquiry_count ?? 0} inquiries · {summary.view_count ?? 0} views ·{' '}
                  {summary.state || 'draft'}
                </Text>
                <View style={styles.tagRow}>
                  <Text style={styles.tag}>
                    {summary.inspection_status || 'inspection pending'}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardPrice}>
                {formatPrice(summary.truwo_price || summary.asking_price)}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  list: { padding: spacing[5] },
  sectionLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    marginBottom: spacing[4],
  },
  empty: {
    fontFamily: text.body.family,
    fontSize: text.body.size,
    color: colors.inkSoft,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    backgroundColor: colors.surface,
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  thumb: { width: 72, height: 72, borderRadius: 0, backgroundColor: colors.paperStrong },
  thumbGhost: {
    width: 72,
    height: 72,
    borderRadius: 0,
    backgroundColor: colors.paperStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbGhostLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.inkMuted,
  },
  cardBody: { flex: 1, gap: 2 },
  cardKicker: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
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
  tagRow: { flexDirection: 'row', gap: spacing[2], marginTop: spacing[2] },
  tag: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.mint,
    borderRadius: 999,
  },
  cardPrice: {
    fontFamily: text.labelLg.family,
    fontSize: text.labelLg.size,
    letterSpacing: 1.2,
    color: colors.mint,
  },
});
