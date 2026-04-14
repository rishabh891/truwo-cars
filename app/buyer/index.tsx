/**
 * Buyer concierge — the "AI" tab. Live thread with optional quoted-car
 * context, sits above the action composer.
 */
import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { WorkspaceHeader } from '@/components/workspace/WorkspaceHeader';
import { WorkspaceTabBar } from '@/components/workspace/WorkspaceTabBar';
import { ActionComposer } from '@/components/workspace/ActionComposer';
import { ThreadBubble } from '@/components/workspace/ThreadBubble';
import { BuyerCarCard } from '@/components/BuyerCarCard';
import { ProfileSheet } from '@/components/workspace/ProfileSheet';
import { useAuth } from '@/hooks/useAuth';
import { useBuyerThread } from '@/features/buyer/useBuyerThread';
import { rememberRecentId } from '@/features/workspace/local-state';
import { BuyerListing, QuotedContext } from '@/features/buyer/types';
import { colors, spacing, text } from '@/theme';

export default function BuyerConciergeScreen() {
  const { user } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);

  const {
    messages,
    sendText,
    thinking,
    quotedContext,
    setQuotedContext,
  } = useBuyerThread(user?.phone);

  const openCar = (car: BuyerListing) => {
    rememberRecentId(car.id);
    router.push(`/buyer/car/${car.id}`);
  };

  const quoteCar = (car: BuyerListing) => {
    const ctx: QuotedContext = {
      carId: car.id,
      title:
        car.title ?? [car.year, car.make, car.model].filter(Boolean).join(' '),
      price: car.price,
      photoUrl: car.photo_urls?.[0],
    };
    setQuotedContext(ctx);
  };

  return (
    <View style={styles.root}>
      <WorkspaceHeader
        eyebrow="buyer ai"
        title="ai."
        subtitle="live thread with your truwo concierge. tap any car to go deep."
        onProfile={() => setProfileOpen(true)}
      />

      <WorkspaceTabBar
        activeKey="concierge"
        tabs={[
          { key: 'concierge', label: 'ai', onPress: () => {} },
          {
            key: 'garage',
            label: 'shortlist',
            onPress: () => router.push('/buyer/garage'),
          },
        ]}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.shortcutsRow}>
            <Pressable
              style={styles.shortcut}
              onPress={() => router.push('/buyer/discover')}
            >
              <Text style={styles.shortcutLabel}>discover</Text>
            </Pressable>
            <Pressable
              style={styles.shortcut}
              onPress={() => router.push('/buyer/garage')}
            >
              <Text style={styles.shortcutLabel}>shortlist</Text>
            </Pressable>
          </View>

          <Text style={styles.threadLabel}>live thread</Text>
          {messages.length === 0 ? (
            <Text style={styles.empty}>
              tap send to start the thread. truwo remembers everything you've said.
            </Text>
          ) : null}
          {messages.map((m) => (
            <ThreadBubble
              key={m.id}
              role={m.role}
              body={m.text}
              footer={
                m.cars?.length ? (
                  <View style={styles.cardsWrap}>
                    {m.cars.map((car) => (
                      <BuyerCarCard
                        key={car.id}
                        car={car}
                        kicker={car.is_verified ? 'verified' : 'inventory'}
                        onOpen={openCar}
                        onTalkAbout={quoteCar}
                      />
                    ))}
                  </View>
                ) : null
              }
            />
          ))}
          {thinking ? (
            <ThreadBubble role="truwo" body="thinking through the next move." />
          ) : null}
        </ScrollView>

        <ActionComposer
          onSend={(text) => sendText(text)}
          placeholder="ask truwo anything"
          disabled={thinking}
          quoted={
            quotedContext ? (
              <View style={styles.quoted}>
                <View style={styles.quotedBody}>
                  <Text style={styles.quotedKicker}>replying about</Text>
                  <Text style={styles.quotedTitle} numberOfLines={1}>
                    {quotedContext.title}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setQuotedContext(undefined)}
                  hitSlop={8}
                >
                  <Text style={styles.quotedClear}>clear</Text>
                </Pressable>
              </View>
            ) : null
          }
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
  },
  cardsWrap: { marginTop: spacing[3], width: '100%' },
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
  quoted: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 2,
    borderLeftWidth: 3,
    borderLeftColor: 'rgba(62,207,165,0.7)',
    backgroundColor: 'rgba(62,207,165,0.07)',
    borderRadius: 0,
  },
  quotedBody: { flex: 1, gap: 2 },
  quotedKicker: {
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.8,
    color: 'rgba(245,242,237,0.38)',
    textTransform: 'uppercase',
  },
  quotedTitle: {
    fontFamily: text.body.family,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.6,
  },
  quotedClear: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    fontFamily: text.label.family,
    fontSize: 9,
    letterSpacing: 1.4,
    color: 'rgba(245,242,237,0.46)',
    textTransform: 'uppercase',
  },
});
