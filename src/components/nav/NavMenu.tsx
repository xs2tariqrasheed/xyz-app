import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PointerEvent } from 'react-native';

import { ChevronGlyph } from '@/components/ui/Glyph';
import { useOpenWebsite } from '@/hooks/useOpenWebsite';
import { websiteTargetLabel } from '@/services/website';
import { colors, radii, shadowValues, space } from '@/theme';

import type { NavLocation, NavMenuItem } from './navItems';

export type NavMenuProps = {
  item: NavMenuItem;
  open: boolean;
  /** The website screen shows one of this menu's pages. */
  active: boolean;
  location: NavLocation;
  onOpenChange: (open: boolean) => void;
};

/**
 * A dropdown in the wide header's inline nav (About, Rates, Contact Us): its
 * pages open in the app's website screen. A mouse opens it on hover; a press
 * toggles it. On web it also closes on a press elsewhere, on Escape, and when
 * focus moves into the page's iframe.
 */
export function NavMenu({ item, open, active, location, onOpenChange }: NavMenuProps) {
  const openWebsite = useOpenWebsite();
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

  const lit = open || active;

  return (
    <View
      ref={rootRef}
      style={styles.root}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, selected: active }}
        aria-haspopup="menu"
        aria-expanded={open}
        onPress={() => onOpenChange(mouseInside.current || !open)}
      >
        {({ pressed, hovered }) => (
          <View style={[styles.trigger, pressed ? styles.triggerPressed : null]}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, hovered || lit ? styles.labelLit : null]}>{item.label}</Text>
              <ChevronGlyph
                direction={open ? 'up' : 'down'}
                color={hovered || lit ? colors.headerFg : colors.headerFgMuted}
                size={6}
              />
            </View>
            <View style={[styles.rule, active ? styles.ruleActive : null]} />
          </View>
        )}
      </Pressable>

      {open ? (
        // The wrapper's top padding bridges the gap, so the mouse can reach the panel without closing it.
        <View style={styles.panelWrap}>
          <View accessibilityRole="menu" style={styles.panel}>
            {item.links.map((link) => {
              const current = location.pathname === '/website' && location.websitePage === link.page;

              return (
                <Pressable
                  key={link.page}
                  accessibilityRole="menuitem"
                  accessibilityLabel={websiteTargetLabel(link)}
                  accessibilityState={{ selected: current }}
                  onPress={() => {
                    onOpenChange(false);
                    void openWebsite(link);
                  }}
                  style={({ pressed, hovered }) => [
                    styles.option,
                    hovered || pressed ? styles.optionHover : null,
                  ]}
                >
                  <Text style={[styles.optionLabel, current ? styles.optionLabelCurrent : null]}>
                    {websiteTargetLabel(link)}
                  </Text>
                </Pressable>
              );
            })}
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
  ruleActive: { backgroundColor: colors.navActive },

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
  optionLabelCurrent: { color: colors.textLink, fontWeight: '700' },
});
