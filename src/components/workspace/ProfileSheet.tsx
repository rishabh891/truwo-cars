/**
 * Bottom sheet (modal) showing the current user's identity + logout action.
 * Not a full page — slides up over content.
 */
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, text } from '@/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { useAuth } from '@/hooks/useAuth';
import { formatIndianPhone } from '@/features/auth/utils';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function ProfileSheet({ visible, onClose }: Props) {
  const { user, logout } = useAuth();

  const roleLabel = user?.role ? user.role : 'pending role';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.headerRow}>
          <Text style={styles.eyebrow}>profile</Text>
          <Pressable onPress={onClose} hitSlop={16}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
        </View>
        <Text style={styles.name}>{user?.name || 'unnamed driver'}</Text>
        <Text style={styles.meta}>{user ? formatIndianPhone(user.phone) : '—'}</Text>
        <Text style={styles.roleTag}>{roleLabel}</Text>

        <View style={{ height: spacing[5] }} />
        <PrimaryButton
          label="sign out"
          variant="ghost"
          onPress={async () => {
            await logout();
            onClose();
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.paperStrong,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    paddingBottom: spacing[7],
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 0,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing[4],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  name: {
    fontFamily: text.heading.family,
    fontSize: text.heading.size,
    color: colors.ink,
    marginTop: spacing[4],
  },
  meta: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkSoft,
    marginTop: spacing[2],
  },
  roleTag: {
    alignSelf: 'flex-start',
    marginTop: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.mint,
    color: colors.mint,
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
