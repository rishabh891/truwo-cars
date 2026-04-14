/**
 * Compact car card used inside thread bubbles + garage lists.
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, text } from '@/theme';
import { BuyerListing } from '@/features/buyer/types';

interface Props {
  car: BuyerListing;
  kicker?: string;
  onOpen?: (car: BuyerListing) => void;
  onTalkAbout?: (car: BuyerListing) => void;
}

function formatPrice(value?: number) {
  if (!value || value <= 0) return '—';
  if (value >= 10_00_000) return `₹ ${(value / 1_00_000).toFixed(1)} L`;
  return `₹ ${Math.round(value / 1000)}k`;
}

function formatKms(value?: number) {
  if (!value || value <= 0) return '';
  if (value >= 1000) return `${Math.round(value / 1000)}k km`;
  return `${value} km`;
}

export function BuyerCarCard({ car, kicker, onOpen, onTalkAbout }: Props) {
  const meta = [car.year?.toString(), formatKms(car.kms_driven), car.fuel_type, car.city]
    .filter(Boolean)
    .join(' · ');

  const hero = car.photo_urls?.[0];

  return (
    <Pressable
      onPress={() => onOpen?.(car)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {hero ? (
        <Image source={{ uri: hero }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbGhost]}>
          <Text style={styles.thumbGhostLabel}>no photo</Text>
        </View>
      )}
      <View style={styles.body}>
        {kicker ? <Text style={styles.kicker}>{kicker}</Text> : null}
        <Text style={styles.title} numberOfLines={2}>
          {car.title ?? [car.year, car.make, car.model].filter(Boolean).join(' ')}
        </Text>
        {!!meta && (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        )}
        <View style={styles.footer}>
          <Text style={styles.price}>{formatPrice(car.price)}</Text>
          {onTalkAbout ? (
            <Pressable onPress={() => onTalkAbout(car)} hitSlop={8} style={styles.talk}>
              <Text style={styles.talkLabel}>talk about this</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 0,
    overflow: 'hidden',
    marginBottom: spacing[3],
  },
  pressed: { opacity: 0.88 },
  thumb: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.paperStrong },
  thumbGhost: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  thumbGhostLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkFaint,
    textTransform: 'uppercase',
  },
  body: { padding: spacing[4], gap: spacing[2] },
  kicker: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: text.heading.family,
    fontSize: 18,
    lineHeight: 24,
    color: colors.ink,
  },
  meta: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkSoft,
  },
  footer: {
    marginTop: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontFamily: text.heading.family,
    fontSize: 18,
    color: colors.ink,
  },
  talk: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: colors.mint,
    borderRadius: 0,
  },
  talkLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.mint,
    textTransform: 'uppercase',
  },
});
