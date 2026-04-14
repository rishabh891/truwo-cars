/**
 * Sticky header for buyer/seller workspace screens.
 * Mirrors the web app's `Workspace.module.css` `.header`:
 *   flex-row with a text block on the left (eyebrow, title + dot, subtitle)
 *   and a bordered square avatar/profile button on the right.
 * The brand dot is always mint.
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, text } from '@/theme';

interface Props {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onProfile?: () => void;
  profileLabel?: string;
  compact?: boolean;
}

export function WorkspaceHeader({
  eyebrow,
  title,
  subtitle,
  onProfile,
  profileLabel = 'PRO',
  compact,
}: Props) {
  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={[styles.title, compact && styles.titleCompact]}>
            {title}
            <Text style={styles.titleDot}>.</Text>
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {onProfile ? (
          <Pressable onPress={onProfile} hitSlop={12} style={styles.avatarBtn}>
            <Text style={styles.avatarLabel}>{profileLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.paper,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 16,
    gap: 16,
  },
  textBlock: { flex: 1 },
  eyebrow: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.8,
    color: 'rgba(245,242,237,0.48)',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontFamily: text.title.family,
    fontSize: 36,
    lineHeight: 34,
    color: colors.ink,
    letterSpacing: -1.8,
    fontWeight: '800',
  },
  titleCompact: { fontSize: 22, lineHeight: 24, letterSpacing: -0.8 },
  titleDot: { color: colors.mint },
  subtitle: {
    marginTop: 9,
    fontFamily: text.body.family,
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(245,242,237,0.65)',
    maxWidth: 340,
  },
  avatarBtn: {
    width: 46,
    height: 46,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.1)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLabel: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.ink,
    textTransform: 'uppercase',
  },
});
