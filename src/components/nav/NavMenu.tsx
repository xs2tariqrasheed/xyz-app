import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PointerEvent } from 'react-native';

import { ChevronGlyph } from '@/components/ui/Glyph';
import { useOpenWebsite } from '@/hooks/useOpenWebsite';
import { websiteTargetLabel, type WebsiteTarget } from '@/services/website';
import { colors, radii, shadowValues, space } from '@/theme';

import type { NavMenuItem } from './navItems';

export type NavMenuProps = {
  item: NavMenuItem;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * A dropdown in the wide header's inline nav (About, Rates, Contact Us): its
 * pages open at their own address. A mouse opens it on hover; a press toggles
 * it. On web it also closes on a press elsewhere, on Escape, and when the
 * window loses focus.
 */
export function NavMenu({ item, open, onOpenChange }: NavMenuProps) {
  const openWebsite = useOpenWebsite();
  const [failure, setFailure] = useState<string | null>(null);
  const rootRef = useRef<View>(null);
  /** A mouse is over the menu: it is already open by hover, so a click must not toggle it shut. */
  const mouseInside = useRef(false);

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    // react-native-web renders a View as a DOM element.
    const root = rootRef.current as unknown as Node | null;
    const close = () => onOpenChange(false);
    const onPointerDown = (event: Event) => {
      if (root && event.target instanceof Node && !root.contains(event.target)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', close);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', close);
    };
  }, [open, onOpenChange]);

  // Touch fires pointer events too; only a mouse opens on hover, or the tap would toggle it shut.
  const onPointerEnter = (event: PointerEvent) => {
    if (event.nativeEvent.pointerType !== 'mouse') return;
    mouseInside.current = true;
    onOpenChange(true);
  };
  const onPointerLeave = (event: PointerEvent) => {
    if (event.nativeEvent.pointerType !== 'mouse') return;
    mouseInside.current = false;
    onOpenChange(false);
  };

  const openLink = async (link: WebsiteTarget) => {
    setFailure(null);
    const message = await openWebsite(link);
    if (message) setFailure(message);
    else onOpenChange(false);
  };

  return (
    <View
      ref={rootRef}
      style={styles.root}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-haspopup="menu"
        aria-expanded={open}
        onPress={() => onOpenChange(mouseInside.current || !open)}
      >
        {({ pressed, hovered }) => (
          <View style={[styles.trigger, pressed ? styles.triggerPressed : null]}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, hovered || open ? styles.labelLit : null]}>{item.label}</Text>
              <ChevronGlyph
                direction={open ? 'up' : 'down'}
                color={hovered || open ? colors.headerFg : colors.headerFgMuted}
                size={6}
              />
            </View>
            <View style={styles.rule} />
          </View>
        )}
      </Pressable>

      {open ? (
        // The wrapper's top padding bridges the gap, so the mouse can reach the panel without closing it.
        <View style={styles.panelWrap}>
          <View accessibilityRole="menu" style={styles.panel}>
            {item.links.map((link) => (
              <Pressable
                key={link.page}
                accessibilityRole="menuitem"
                accessibilityLabel={websiteTargetLabel(link)}
                onPress={() => void openLink(link)}
                style={({ pressed, hovered }) => [
                  styles.option,
                  hovered || pressed ? styles.optionHover : null,
                ]}
              >
                <Text style={styles.optionLabel}>{websiteTargetLabel(link)}</Text>
              </Pressable>
            ))}
            {failure ? (
              <Text accessibilityRole="alert" style={styles.failure}>
                {failure}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'relative' },

  // Matches the inline nav's link items in AppHeader.
  trigger: { alignItems: 'center', gap: 5, paddingTop: space.sm, paddingBottom: space.xs },
  triggerPressed: { opacity: 0.75 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  label: { color: colors.headerFgMuted, fontSize: 14, fontWeight: '600' },
  labelLit: { color: colors.headerFg },
  rule: { height: 2, width: '100%', borderRadius: 1, backgroundColor: 'transparent' },

  panelWrap: {
    position: 'absolute',
    top: '100%',
    left: -space.md,
    paddingTop: space.sm,
    zIndex: 10,
  },
  panel: {
    minWidth: 220,
    paddingVertical: space.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    boxShadow: shadowValues.md,
  },
  option: { paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  optionHover: { backgroundColor: colors.surfaceSunken },
  optionLabel: { color: colors.textStrong, fontSize: 14, fontWeight: '500' },
  failure: { color: colors.danger, fontSize: 12, paddingHorizontal: space.md, paddingVertical: space.sm },
});
