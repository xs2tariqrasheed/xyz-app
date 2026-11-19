import { Pressable, StyleSheet, View } from 'react-native';

import { NAV_MESSAGES } from '@/constants/messages';
import { colors, radii } from '@/theme';

export type MenuButtonProps = {
  onPress: () => void;
  /** Morphs the bars into a cross while the drawer is open. */
  open?: boolean;
};

/** Hamburger toggle. Three views — no icon package needed. */
export function MenuButton({ onPress, open }: MenuButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? NAV_MESSAGES.CLOSE_MENU : NAV_MESSAGES.OPEN_MENU}
      accessibilityState={{ expanded: !!open }}
      aria-expanded={!!open}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
    >
      <View style={[styles.bar, open ? styles.barTopOpen : null]} />
      <View style={[styles.bar, open ? styles.barMiddleOpen : null]} />
      <View style={[styles.bar, open ? styles.barBottomOpen : null]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.headerControlBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pressed: { backgroundColor: colors.headerControlPressed },
  bar: { width: 18, height: 2, borderRadius: 1, backgroundColor: colors.headerFg },
  barTopOpen: { transform: [{ translateY: 6 }, { rotate: '45deg' }] },
  barMiddleOpen: { opacity: 0 },
  barBottomOpen: { transform: [{ translateY: -6 }, { rotate: '-45deg' }] },
});
