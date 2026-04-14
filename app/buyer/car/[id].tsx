/**
 * Buyer car detail. Loads the full record from the backend and renders the
 * trust-first detail view: hero image, price anchor, spec strip, seller &
 * trust notes, shortlist toggle.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { PrimaryButton } from '@/components/PrimaryButton';
import { api } from '@/lib/api';
import {
  getShortlistedIds,
  rememberRecentId,
  toggleShortlistedId,
} from '@/features/workspace/local-state';
import { BuyerCarDetailResponse } from '@/features/buyer/types';
import { colors, spacing, text } from '@/theme';

function formatPrice(value?: number) {
  if (!value || value <= 0) return '—';
  if (value >= 10_00_000) return `₹ ${(value / 1_00_000).toFixed(2)} L`;
  return `₹ ${Math.round(value / 1000)}k`;
}

export default function CarDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id ?? '';

  const [car, setCar] = useState<BuyerCarDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      rememberRecentId(id);
      const ids = await getShortlistedIds();
      if (mounted) setSaved(ids.includes(id));
      try {
        const res = await api.get<BuyerCarDetailResponse>(
          `/api/buyer/cars/${id}/detail`,
        );
        if (mounted) setCar(res);
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'failed to load car');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  const toggleSaved = async () => {
    const ids = await toggleShortlistedId(id);
    setSaved(ids.includes(id));
  };

  const hero = car?.photo_urls?.[0];
  const meta = [
    car?.year?.toString(),
    car?.kms_driven ? `${Math.round(car.kms_driven / 1000)}k km` : undefined,
    car?.fuel_type,
    car?.transmission,
    car?.num_owners ? `${car.num_owners} owner` : undefined,
    car?.city,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="car detail"
        title={car?.title ?? 'loading…'}
        compact
      />

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.mint} />
        </View>
      ) : error ? (
        <View style={styles.loading}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {hero ? (
            <Image source={{ uri: hero }} style={styles.hero} />
          ) : (
            <View style={[styles.hero, styles.heroGhost]}>
              <Text style={styles.ghostLabel}>no photo available</Text>
            </View>
          )}

          <View style={styles.priceRow}>
            <View style={{ flex: 1 }}>
              {!!meta && <Text style={styles.meta}>{meta}</Text>}
            </View>
            <View>
              <Text style={styles.priceLabel}>current anchor</Text>
              <Text style={styles.price}>{formatPrice(car?.price)}</Text>
            </View>
          </View>

          {car?.trust_summary?.length ? (
            <View style={styles.trustTags}>
              {car.trust_summary.map((tag, i) => (
                <View key={i} style={styles.trustTag}>
                  <Text style={styles.trustTagLabel}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <PrimaryButton
              label="back to thread"
              variant="ghost"
              onPress={() => router.push('/buyer')}
              style={styles.actionBtn}
            />
            <PrimaryButton
              label={saved ? 'saved' : 'save'}
              variant={saved ? 'mint' : 'ghost'}
              onPress={toggleSaved}
              style={styles.actionBtn}
            />
          </View>

          <View style={styles.panel}>
            <Text style={styles.panelHeading}>seller & trust</Text>
            {car?.seller ? (
              <View style={styles.trustDetails}>
                <DetailBlock label="why selling" body={car.seller.why_selling} />
                <DetailBlock label="seller notes" body={car.seller.notes} />
                <DetailBlock label="service history" body={car.seller.service_history} />
                <DetailBlock label="accidents" body={car.seller.accident_history} />
                <DetailBlock label="insurance" body={car.seller.insurance} />
                <DetailBlock label="benchmark" body={car.seller.benchmark} />
              </View>
            ) : (
              <Text style={styles.empty}>
                seller narrative is still light on this one. head back to the thread
                to ask truwo about it.
              </Text>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function DetailBlock({ label, body }: { label: string; body?: string }) {
  if (!body) return null;
  return (
    <View style={styles.detailBlock}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: {
    fontFamily: text.body.family,
    fontSize: text.body.size,
    color: colors.danger,
    paddingHorizontal: spacing[5],
    textAlign: 'center',
  },
  content: { padding: spacing[5], paddingBottom: spacing[8] },
  hero: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: colors.paperStrong,
    borderRadius: 0,
    marginBottom: spacing[5],
  },
  heroGhost: { alignItems: 'center', justifyContent: 'center' },
  ghostLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkFaint,
    textTransform: 'uppercase',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  meta: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkSoft,
    lineHeight: 18,
  },
  priceLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    textAlign: 'right',
  },
  price: {
    fontFamily: text.title.family,
    fontSize: 30,
    color: colors.ink,
    textAlign: 'right',
    marginTop: 4,
  },
  trustTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[5],
  },
  trustTag: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(126,206,176,0.45)',
    borderRadius: 0,
    backgroundColor: 'rgba(126,206,176,0.08)',
  },
  trustTagLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[6],
  },
  actionBtn: { flex: 1, alignSelf: 'stretch' },
  panel: {
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    borderRadius: 0,
    padding: spacing[4],
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  panelHeading: {
    fontFamily: text.heading.family,
    fontSize: 18,
    color: colors.ink,
    marginBottom: spacing[4],
  },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
    lineHeight: 20,
  },
  trustDetails: { gap: spacing[4] },
  detailBlock: { gap: spacing[2] },
  detailLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  detailBody: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.ink,
  },
});
