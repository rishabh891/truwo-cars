/**
 * Seller listing detail — hero + status, seller note, active inquiries,
 * and "continue with truwo" / "enhance photos" actions. Tapping an inquiry
 * loads that buyer thread back into the concierge context and routes back
 * to /seller.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { useAuth } from '@/hooks/useAuth';
import {
  enhanceListingPhotos,
  fetchSellerListingDetail,
  formatPrice,
} from '@/features/seller/listings';
import { writeConciergeContext } from '@/features/seller/concierge-context';
import type { SellerListingDetail } from '@/features/seller/types';
import { colors, radius, spacing, text } from '@/theme';

export default function SellerListingDetailScreen() {
  const params = useLocalSearchParams<{ id: string; buyer?: string }>();
  const { user, loading } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [detail, setDetail] = useState<SellerListingDetail | null>(null);
  const [enhancing, setEnhancing] = useState(false);

  const id = params?.id;
  const buyerPhoneParam = typeof params?.buyer === 'string' ? params.buyer : undefined;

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

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchSellerListingDetail(id, buyerPhoneParam).then((res) => {
      if (!cancelled) setDetail(res);
    });
    return () => {
      cancelled = true;
    };
  }, [id, buyerPhoneParam]);

  const carLabel = useMemo(() => {
    const car = detail?.detail?.car;
    if (!car) return detail?.summary?.title || 'listing detail';
    return [car.year, car.make, car.model, car.variant].filter(Boolean).join(' ');
  }, [detail]);

  const loadIntoConcierge = (overrides?: { buyerPhone?: string; threadKey?: string }) => {
    if (!id) return;
    void writeConciergeContext({
      kind: 'seller-listing',
      id,
      buyerPhone: overrides?.buyerPhone,
      threadKey: overrides?.threadKey,
      source: 'seller-listing-detail',
    });
    router.push('/seller');
  };

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        compact
        eyebrow="seller detail"
        title="listing detail."
        subtitle="load the listing back into concierge when you need truwo to act."
        onProfile={() => setProfileOpen(true)}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {detail ? (
          <>
            {detail.summary?.hero_photo ? (
              <Image source={{ uri: detail.summary.hero_photo }} style={styles.hero} />
            ) : null}

            <View style={styles.panel}>
              <Text style={styles.eyebrow}>listing status</Text>
              <Text style={styles.title}>{carLabel}</Text>
              <Text style={styles.body}>
                {formatPrice(detail.summary?.truwo_price || detail.summary?.asking_price)} ·{' '}
                {detail.summary?.state || 'draft'} ·{' '}
                {detail.summary?.inquiry_count ?? 0} inquiries
              </Text>
              <View style={styles.tagRow}>
                <Text style={styles.tag}>
                  {detail.summary?.published ? 'live' : 'draft'}
                </Text>
                {detail.detail?.verification?.inspection_type ? (
                  <Text style={styles.tag}>{detail.detail.verification.inspection_type}</Text>
                ) : null}
                {detail.detail?.verification?.identity_platform ? (
                  <Text style={styles.tag}>{detail.detail.verification.identity_platform}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.panel}>
              <Text style={styles.eyebrow}>seller notes</Text>
              <Text style={styles.body}>
                {detail.detail?.seller_note ||
                  detail.detail?.reason_for_selling ||
                  'no extra seller note captured yet.'}
              </Text>
            </View>

            <View style={styles.panel}>
              <Text style={styles.eyebrow}>active inquiries</Text>
              {(detail.inquiries ?? []).length === 0 ? (
                <Text style={styles.body}>no buyer thread attached yet.</Text>
              ) : (
                detail.inquiries!.map((inquiry, index) => (
                  <Pressable
                    key={`${inquiry.thread_key || inquiry.buyer_phone || index}`}
                    style={styles.inquiry}
                    onPress={() =>
                      loadIntoConcierge({
                        buyerPhone: inquiry.buyer_phone,
                        threadKey: inquiry.thread_key,
                      })
                    }
                  >
                    <Text style={styles.inquiryKicker}>
                      {inquiry.intent || 'buyer coordination'}
                    </Text>
                    <Text style={styles.inquiryTitle}>
                      {inquiry.buyer_name || inquiry.buyer_phone || 'buyer'}
                    </Text>
                    {inquiry.latest_message ? (
                      <Text style={styles.inquiryBody}>{inquiry.latest_message}</Text>
                    ) : null}
                  </Pressable>
                ))
              )}
            </View>

            <View style={styles.actions}>
              <Pressable
                style={styles.primaryButton}
                onPress={() =>
                  loadIntoConcierge({
                    buyerPhone: detail.inquiries?.[0]?.buyer_phone,
                    threadKey: detail.inquiries?.[0]?.thread_key,
                  })
                }
              >
                <Text style={styles.primaryButtonLabel}>continue with truwo</Text>
              </Pressable>
              <Pressable
                style={[styles.ghostButton, enhancing && styles.ghostButtonDisabled]}
                disabled={enhancing}
                onPress={async () => {
                  if (!id) return;
                  setEnhancing(true);
                  try {
                    await enhanceListingPhotos(id);
                  } finally {
                    setEnhancing(false);
                  }
                }}
              >
                <Text style={styles.ghostButtonLabel}>
                  {enhancing ? 'enhancing photos…' : 'enhance photos'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.panel}>
            <Text style={styles.body}>could not load this listing right now.</Text>
          </View>
        )}
      </ScrollView>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing[5], gap: spacing[4] },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 0,
    backgroundColor: colors.paperStrong,
  },
  panel: {
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    backgroundColor: colors.surface,
    gap: spacing[2],
  },
  eyebrow: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: text.heading.family,
    fontSize: text.heading.size,
    color: colors.ink,
  },
  body: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.inkSoft,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[2] },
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
  inquiry: {
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    backgroundColor: colors.paperStrong,
    marginTop: spacing[3],
    gap: 2,
  },
  inquiryKicker: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  inquiryTitle: {
    fontFamily: text.body.family,
    fontSize: text.body.size,
    color: colors.ink,
  },
  inquiryBody: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
    marginTop: spacing[1],
  },
  actions: { gap: spacing[3] },
  primaryButton: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.ink,
    borderRadius: 0,
    alignItems: 'center',
  },
  primaryButtonLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.paper,
    textTransform: 'uppercase',
  },
  ghostButton: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    alignItems: 'center',
  },
  ghostButtonDisabled: { opacity: 0.5 },
  ghostButtonLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkSoft,
    textTransform: 'uppercase',
  },
});
