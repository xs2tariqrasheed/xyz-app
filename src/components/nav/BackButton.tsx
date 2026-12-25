import { Pressable, StyleSheet, Text } from 'react-native';

import { ChevronLeftGlyph } from '@/components/ui/Glyph';
import { NAV_MESSAGES } from '@/constants/messages';
import { colors, radii, space } from '@/theme';

export type BackButtonProps = {
  /** The previous screen's name. */
  label: string;
  onPress: () => void;
};

/** The page's way back: an arrow and the name of the screen it returns to. */
export function BackButton({ label, onPress }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={NAV_MESSAGES.BACK_TO(label)}
      onPress={onPress}
      // The pill is compact; the slop keeps a full 44pt touch target on phones.
      hitSlop={{ top: 7, bottom: 7, left: 6, right: 6 }}
      style={({ pressed }) => [styles.pill, pressed ? styles.pressed : null]}
    >
      <ChevronLeftGlyph color={colors.textStrong} size={13} />
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '60%',
    height: 30,
    gap: 2,
    paddingLeft: space.xs + 2,
    paddingRight: space.md - 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceSunken },
  label: { flexShrink: 1, color: colors.textStrong, fontSize: 13, fontWeight: '600' },
});
