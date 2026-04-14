/**
 * Buyer discovery screen — three sub-tabs over the same surface:
 *   • picks       → AI recommendations (`fetchRecommendations`)
 *   • search      → fresh scraped results across sources (`fetchSearchCars`)
 *   • verified    → truwo-verified listings only (`fetchVerifiedListings`)
 *
 * Mirrors the web app's `/recommendations`, `/search/:id`, and `/verified`
 * pages, collapsed into one screen because mobile real-estate is tighter
 * and the buyer mostly toggles between "what does truwo think" and
 * "what's actually out there".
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
import { BuyerCarCard } from '@/components/BuyerCarCard';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { rememberRecentId } from '@/features/workspace/local-state';
import {
  Recommendation,
  VerifiedListing,
  fetchRecommendations,
  fetchSearchCars,
  fetchVerifiedListings,
  refreshRecommendations,
  startSearch,
} from '@/features/buyer/discovery';
import type { BuyerListing } from '@/features/buyer/types';
import { colors, radius, spacing, text } from '@/theme';

type Tab = 'picks' | 'search' | 'verified';

export default function DiscoverScreen() {
  const [tab, setTab] = useState<Tab>('picks');
  const [profileOpen, setProfileOpen] = useState(false);

  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [recsLoading, setRecsLoading] = useState(true);

  const [searchCars, setSearchCars] = useState<BuyerListing[]>([]);
  const [searchLoading, setSearchLoading] = useState(true);
  const [searchRefreshing, setSearchRefreshing] = useState(false);

  const [verified, setVerified] = useState<VerifiedListing[]>([]);
  const [verifiedLoading, setVerifiedLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setRecsLoading(true);
    setSearchLoading(true);
    setVerifiedLoading(true);
    const [r, s, v] = await Promise.all([
      fetchRecommendations(),
      fetchSearchCars(),
      fetchVerifiedListings(30),
    ]);
    setRecs(r);
    setSearchCars(s);
    setVerified(v);
    setRecsLoading(false);
    setSearchLoading(false);
    setVerifiedLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  const onRefresh = useCallback(async () => {
    if (tab === 'picks') {
      setSearchRefreshing(true);
      const fresh = await refreshRecommendations();
      if (fresh.length) setRecs(fresh);
      setSearchRefreshing(false);
    } else if (tab === 'search') {
      setSearchRefreshing(true);
      await startSearch();
      const cars = await fetchSearchCars();
      setSearchCars(cars);
      setSearchRefreshing(false);
    } else {
      setSearchRefreshing(true);
      const v = await fetchVerifiedListings(30);
      setVerified(v);
      setSearchRefreshing(false);
    }
  }, [tab]);

  const openCar = (car: BuyerListing) => {
    rememberRecentId(car.id);
    router.push(`/buyer/car/${car.id}`);
  };

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="discover"
        title="discover."
        subtitle="picks, fresh results, verified inventory — one place."
        onProfile={() => setProfileOpen(true)}
      />

      <View style={styles.tabRow}>
        {(['picks', 'search', 'verified'] as Tab[]).map((key) => {
          const active = key === tab;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tab, active && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {key}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={searchRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.mint}
          />
        }
      >
        {tab === 'picks' ? (
          <PicksTab loading={recsLoading} recs={recs} onOpen={openCar} />
        ) : tab === 'search' ? (
          <SearchTab loading={searchLoading} cars={searchCars} onOpen={openCar} />
        ) : (
          <VerifiedTab loading={verifiedLoading} cars={verified} onOpen={openCar} />
        )}
      </ScrollView>

      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </View>
  );
}

function PicksTab({
  loading,
  recs,
  onOpen,
}: {
  loading: boolean;
  recs: Recommendation[];
  onOpen: (car: BuyerListing) => void;
}) {
  if (loading) return <Loading />;
  if (recs.length === 0) {
    return (
      <Empty
        text="no picks yet. ask truwo to find cars in the concierge thread first."
      />
    );
  }
  return (
    <View style={{ gap: spacing[4] }}>
      {recs.map((rec) => {
        const car = rec.car;
        if (!car) return null;
        return (
          <View key={rec.id} style={styles.recCard}>
            <View style={styles.recHeader}>
              <Text style={styles.recRank}>#{rec.rank}</Text>
              <Text style={styles.recScore}>{Math.round(rec.score)}/100</Text>
            </View>
            <BuyerCarCard car={car} kicker="recommended" onOpen={onOpen} />
            {rec.reasoning ? (
              <Text style={styles.recReason}>{rec.reasoning}</Text>
            ) : null}
            {rec.pros?.length ? (
              <View style={styles.bulletList}>
                {rec.pros.map((p, i) => (
                  <Text key={`p-${i}`} style={styles.bulletPro}>
                    + {p}
                  </Text>
                ))}
              </View>
            ) : null}
            {rec.cons?.length ? (
              <View style={styles.bulletList}>
                {rec.cons.map((c, i) => (
                  <Text key={`c-${i}`} style={styles.bulletCon}>
                    − {c}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function SearchTab({
  loading,
  cars,
  onOpen,
}: {
  loading: boolean;
  cars: BuyerListing[];
  onOpen: (car: BuyerListing) => void;
}) {
  if (loading) return <Loading />;
  if (cars.length === 0) {
    return (
      <Empty text="no fresh results yet. pull to refresh and truwo will search across sources." />
    );
  }
  return (
    <View style={{ gap: spacing[3] }}>
      {cars.map((car) => (
        <BuyerCarCard
          key={car.id}
          car={car}
          kicker={car.is_verified ? 'verified' : 'fresh'}
          onOpen={onOpen}
        />
      ))}
    </View>
  );
}

function VerifiedTab({
  loading,
  cars,
  onOpen,
}: {
  loading: boolean;
  cars: VerifiedListing[];
  onOpen: (car: BuyerListing) => void;
}) {
  if (loading) return <Loading />;
  if (cars.length === 0) {
    return <Empty text="no truwo-verified listings yet. check back soon." />;
  }
  return (
    <View style={{ gap: spacing[3] }}>
      {cars.map((car) => (
        <View key={car.id}>
          <BuyerCarCard car={car} kicker="truwo verified" onOpen={onOpen} />
          {car.benchmark?.deal_rating ? (
            <Text style={styles.benchmark}>
              {car.benchmark.deal_rating}
              {typeof car.benchmark.price_diff_pct === 'number'
                ? ` · ${car.benchmark.price_diff_pct > 0 ? '+' : ''}${car.benchmark.price_diff_pct.toFixed(0)}% vs market`
                : ''}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function Loading() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.mint} />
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
  loading: { paddingVertical: spacing[7], alignItems: 'center' },
  empty: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.inkSoft,
  },
  recCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    padding: spacing[4],
    backgroundColor: colors.surface,
    gap: spacing[3],
  },
  recHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recRank: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  recScore: {
    fontFamily: text.labelLg.family,
    fontSize: text.labelLg.size,
    letterSpacing: 1.2,
    color: colors.mint,
  },
  recReason: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.inkSoft,
  },
  bulletList: { gap: 2 },
  bulletPro: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.mint,
  },
  bulletCon: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.danger,
  },
  benchmark: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.amber,
    textTransform: 'uppercase',
    marginTop: -spacing[2],
    marginBottom: spacing[3],
    paddingHorizontal: spacing[2],
  },
});
