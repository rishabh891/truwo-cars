/**
 * Shortlist / garage. Hydrates shortlisted + recent IDs from AsyncStorage,
 * then fetches detail for each so we can render rich cards.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { WorkspaceTabBar } from '@/components/workspace/WorkspaceTabBar';
import { BuyerCarCard } from '@/components/BuyerCarCard';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { api } from '@/lib/api';
import {
  getRecentIds,
  getShortlistedIds,
} from '@/features/workspace/local-state';
import { BuyerCarDetailResponse, BuyerListing } from '@/features/buyer/types';
import { colors, spacing, text } from '@/theme';

export default function GarageScreen() {
  const [carsById, setCarsById] = useState<Record<string, BuyerListing>>({});
  const [shortlistIds, setShortlistIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [shortlist, recents] = await Promise.all([
      getShortlistedIds(),
      getRecentIds(),
    ]);
    setShortlistIds(shortlist);
    setRecentIds(recents);

    const ids = Array.from(new Set([...shortlist, ...recents]));
    const results = await Promise.allSettled(
      ids.map((id) => api.get<BuyerCarDetailResponse>(`/api/buyer/cars/${id}/detail`)),
    );
    const map: Record<string, BuyerListing> = {};
    results.forEach((res, i) => {
      if (res.status === 'fulfilled' && res.value) {
        const v = res.value;
        map[ids[i]] = {
          id: v.id,
          title: v.title,
          year: v.year,
          kms_driven: v.kms_driven,
          fuel_type: v.fuel_type,
          transmission: v.transmission,
          num_owners: v.num_owners,
          city: v.city,
          price: v.price,
          photo_urls: v.photo_urls,
          is_verified: v.is_verified,
        };
      }
    });
    setCarsById(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  const shortlistCars = shortlistIds.map((id) => carsById[id]).filter(Boolean);
  const recentCars = recentIds
    .filter((id) => !shortlistIds.includes(id))
    .map((id) => carsById[id])
    .filter(Boolean);

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="buyer shortlist"
        title="shortlist."
        subtitle="saved cars stay close. recent visits too."
        onProfile={() => setProfileOpen(true)}
      />
      <WorkspaceTabBar
        activeKey="garage"
        tabs={[
          {
            key: 'concierge',
            label: 'ai',
            onPress: () => router.replace('/buyer'),
          },
          { key: 'garage', label: 'shortlist', onPress: () => {} },
        ]}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Section label="saved">
          {shortlistCars.length === 0 ? (
            <Empty text={loading ? 'loading your shortlist…' : 'nothing saved yet.'} />
          ) : (
            shortlistCars.map((car) => (
              <BuyerCarCard
                key={car.id}
                car={car}
                kicker="saved"
                onOpen={(c) => router.push(`/buyer/car/${c.id}`)}
              />
            ))
          )}
        </Section>

        <Section label="recent">
          {recentCars.length === 0 ? (
            <Empty text="no recent views yet." />
          ) : (
            recentCars.map((car) => (
              <BuyerCarCard
                key={car.id}
                car={car}
                kicker="recent"
                onOpen={(c) => router.push(`/buyer/car/${c.id}`)}
              />
            ))
          )}
        </Section>
      </ScrollView>
      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Empty({ text: body }: { text: string }) {
  return <Text style={styles.empty}>{body}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing[5] },
  section: { marginBottom: spacing[6] },
  sectionLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
    marginBottom: spacing[3],
  },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
  },
});
