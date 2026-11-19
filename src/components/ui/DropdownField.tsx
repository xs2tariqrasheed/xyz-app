import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { UI_MESSAGES } from '@/constants/messages';
import { colors, radii, shadows, space } from '@/theme';

import { ChevronGlyph, TickGlyph } from './Glyph';
import { PickerField } from './PickerField';
import type { SelectOption } from './SelectField';

export type DropdownFieldProps<T extends string> = {
  label: string;
  /** The chosen option's `value`. Pass `''` (part of `T`) while nothing is picked yet. */
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (next: T) => void;
  /** Leading icon in the closed control. Defaults to a chevron well. */
  icon?: React.ReactNode;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  style?: StyleProp<ViewStyle>;
};

/** Where the menu opens: the control's box on screen, and the window it was measured in. */
type Anchor = { x: number; y: number; width: number; height: number; windowWidth: number };

/** Gap between the control and the menu. */
const MENU_OFFSET = space.xs;
/** Tallest the menu grows before it scrolls. */
const MENU_MAX_HEIGHT = 280;
/** Every option row is this tall, so the menu's height is known before it renders. */
const OPTION_HEIGHT = 44;
/** Space kept clear between the menu and the window edge. */
const EDGE_MARGIN = space.md;

/**
 * Dropdown for a short list: a menu drops down right under the control and a
 * tap picks an option, with no confirm step. Use `SelectField` for long or
 * searchable lists.
 *
 * The menu is drawn in a transparent modal at the control's measured position:
 * an absolutely positioned child would be covered by later rows on iOS and
 * Android, where `zIndex` only orders siblings. Same look on web, iOS and
 * Android. It opens upward when there is no room below.
 */
export function DropdownField<T extends string>({
  label,
  value,
  options,
  onChange,
  icon,
  placeholder = UI_MESSAGES.SELECT,
  required,
  hint,
  error,
  style,
}: DropdownFieldProps<T>) {
  const { width, height } = useWindowDimensions();
  const controlRef = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const selected = options.find((option) => option.value === value);
  // A resize or rotation moves the control; the menu closes rather than float.
  const open = anchor !== null && anchor.windowWidth === width;

  const openMenu = () => {
    controlRef.current?.measureInWindow((x, y, w, h) =>
      setAnchor({ x, y, width: w, height: h, windowWidth: width }),
    );
  };

  const close = () => setAnchor(null);

  const pick = (next: T) => {
    onChange(next);
    close();
  };

  let menuPosition: ViewStyle | null = null;
  if (anchor) {
    const menuHeight = Math.min(MENU_MAX_HEIGHT, options.length * OPTION_HEIGHT + space.xs * 2 + 2);
    const below = anchor.y + anchor.height + MENU_OFFSET;
    const fitsBelow = below + menuHeight <= height - EDGE_MARGIN;
    const roomAbove = anchor.y - MENU_OFFSET - EDGE_MARGIN;
    menuPosition = {
      left: anchor.x,
      width: anchor.width,
      ...(fitsBelow || roomAbove < menuHeight
        ? { top: below }
        : { bottom: height - anchor.y + MENU_OFFSET }),
    };
  }

  return (
    <>
      <PickerField
        label={label}
        required={required}
        hint={hint}
        error={error}
        style={style}
        value={selected?.label}
        caption={selected?.description}
        placeholder={placeholder}
        icon={icon ?? <ChevronGlyph direction="down" color={colors.primary[600]} size={9} />}
        onPress={open ? close : openMenu}
        controlRef={controlRef}
        expanded={open}
      />

      <Modal transparent visible={open} animationType="none" onRequestClose={close} statusBarTranslucent>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={`Close ${label}`}
        />
        <View style={[styles.menu, menuPosition]} accessibilityRole="menu" accessibilityLabel={label}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled">
            {options.map((option) => {
              const active = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={option.label}
                  onPress={() => pick(option.value)}
                  style={({ pressed }) => [
                    styles.option,
                    active ? styles.optionActive : null,
                    pressed ? styles.optionPressed : null,
                  ]}
                >
                  <Text
                    style={[styles.optionLabel, active ? styles.optionLabelActive : null]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                  {active ? <TickGlyph /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    maxHeight: MENU_MAX_HEIGHT,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: space.xs,
    ...shadows.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    height: OPTION_HEIGHT,
    paddingHorizontal: space.md,
    borderRadius: radii.sm,
  },
  optionActive: { backgroundColor: colors.surfaceSelected },
  optionPressed: { backgroundColor: colors.surfaceSunken },
  optionLabel: { flex: 1, color: colors.textStrong, fontSize: 15, fontWeight: '600' },
  optionLabelActive: { color: colors.primary[600] },
});
