/**
 * Two-tab bar used by both buyer + seller workspaces.
 * (`AI | Shortlist` for buyer, `AI | Listings` for seller.)
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, text } from '@/theme';

export interface WorkspaceTab {
  key: string;
  label: string;
  onPress: () => void;
}

interface Props {
  tabs: WorkspaceTab[];
  activeKey: string;
}

export function WorkspaceTabBar({ tabs, activeKey }: Props) {
  return (
    <View style={styles.row}>
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            onPress={tab.onPress}
            style={[styles.tab, active && styles.tabActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: spacing[3],
    padding: 5,
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(245,242,237,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  tab: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: colors.ink,
  },
  label: {
    fontFamily: text.label.family,
    fontSize: 11,
    letterSpacing: 1.6,
    color: 'rgba(245,242,237,0.48)',
    textTransform: 'uppercase',
  },
  labelActive: { color: '#111' },
});
