import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, shadowValues, space } from '@/theme';

/** The quiet Edit action used across the Preview. */
export function EditLink({ label, context, onPress }: { label: string; context?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={context ? `${label} ${context}` : label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.edit, pressed ? styles.editPressed : null]}
    >
      <Text style={styles.editLabel}>{label}</Text>
    </Pressable>
  );
}

/** A circle with the passenger's initials, standing in for a person icon. */
export function InitialsAvatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{initials}</Text>
    </View>
  );
}

/** The white card both Preview panels are drawn on. */
export const previewCardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
    boxShadow: shadowValues.sm,
  },
});

const styles = StyleSheet.create({
  edit: { paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: radii.sm },
  editPressed: { backgroundColor: colors.surfaceSelected },
  editLabel: { color: colors.textLink, fontSize: 14, fontWeight: '700' },

  avatar: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.primary[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.textOnPrimary, fontSize: 13, fontWeight: '800' },
});
