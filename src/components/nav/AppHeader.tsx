import { Link, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { XyzLogo } from '@/components/brand/XyzLogo';
import { NAV_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { breakpoints, colors, headerMaxWidth, radii, shadowValues, space } from '@/theme';

import { MenuButton } from './MenuButton';
import { NavDrawer } from './NavDrawer';
import { NavIcon } from './NavIcon';
import { isNavItemActive, NAV_ITEMS } from './navItems';

/**
 * App chrome: brand mark plus primary navigation. The page's own heading lives
 * in the page body (`PageHeading`), not here.
 *
 * Mobile first — the links live in a drawer behind a hamburger, and only
 * unfold into an inline row, with Log out as a button at its end, once the
 * header is wide enough to hold them.
 */
export function AppHeader() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { status, signOut } = useAuth();

  const inlineNav = width >= breakpoints.nav;
  // Derived, not synced: a rotate to landscape (or a desktop resize) closes the
  // drawer on its own rather than stranding it behind an inline nav.
  const drawerOpen = menuOpen && !inlineNav;

  return (
    <View
      style={[
        styles.header,
        inlineNav ? styles.headerBar : styles.headerCompact,
        { paddingTop: insets.top + space.md },
      ]}
    >
      <View style={[styles.inner, inlineNav ? styles.innerBar : null]}>
        <Link href="/" asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={NAV_MESSAGES.HOME_LINK_A11Y}>
            {({ pressed }) => (
              <View style={[styles.brand, pressed ? styles.brandPressed : null]}>
                <XyzLogo size={inlineNav ? 48 : 44} tone="onDark" />
                <View>
                  <Text style={styles.wordmark}>{NAV_MESSAGES.WORDMARK}</Text>
                  <Text style={styles.wordmarkSub}>{NAV_MESSAGES.WORDMARK_SUB}</Text>
                </View>
              </View>
            )}
          </Pressable>
        </Link>

        {inlineNav ? (
          <View style={styles.nav}>
            <View style={styles.links}>
              {NAV_ITEMS.map((item) => {
                const active = isNavItemActive(item, pathname);

                return (
                  <Link key={item.match} href={item.href} asChild>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityState={{ selected: active }}
                      aria-current={active ? 'page' : undefined}
                    >
                      {({ pressed, hovered }) => (
                        <View style={[styles.navItem, pressed ? styles.navItemPressed : null]}>
                          <Text
                            style={[
                              styles.navLabel,
                              hovered ? styles.navLabelHover : null,
                              active ? styles.navLabelActive : null,
                            ]}
                          >
                            {item.label}
                          </Text>
                          <View style={[styles.navRule, active ? styles.navRuleActive : null]} />
                        </View>
                      )}
                    </Pressable>
                  </Link>
                );
              })}
            </View>

            {status === 'signedIn' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void signOut()}
                style={({ pressed, hovered }) => [
                  styles.logout,
                  hovered || pressed ? styles.logoutActive : null,
                ]}
              >
                <NavIcon name="logout" color={colors.textOnPrimary} size={18} />
                <Text style={styles.logoutLabel}>{NAV_MESSAGES.LOG_OUT}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <MenuButton open={drawerOpen} onPress={() => setMenuOpen((open) => !open)} />
        )}
      </View>

      <NavDrawer visible={drawerOpen} onClose={() => setMenuOpen(false)} pathname={pathname} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.headerBg,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
    // Paints over the page as it scrolls under the bar's shadow.
    zIndex: 1,
  },
  // Phones and tablets keep the rounded navy cap.
  headerCompact: {
    borderBottomLeftRadius: radii.xl + 6,
    borderBottomRightRadius: radii.xl + 6,
  },
  // Desktop: a flat, full-width bar.
  headerBar: {
    paddingHorizontal: space.xl,
    boxShadow: shadowValues.md,
  },

  inner: {
    width: '100%',
    maxWidth: headerMaxWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.lg,
  },
  innerBar: { gap: space.xl },

  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  brandPressed: { opacity: 0.8 },
  wordmark: { color: colors.headerFg, fontSize: 17, fontWeight: '800', letterSpacing: 1.4 },
  wordmarkSub: {
    color: colors.headerFgMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginTop: 1,
  },

  nav: { flexDirection: 'row', alignItems: 'center', gap: space.xl, flexShrink: 1 },
  links: { flexDirection: 'row', alignItems: 'center', gap: space.lg, flexShrink: 1 },
  navItem: { alignItems: 'center', gap: 5, paddingTop: space.sm, paddingBottom: space.xs },
  navItemPressed: { opacity: 0.75 },
  navLabel: { color: colors.headerFgMuted, fontSize: 14, fontWeight: '600' },
  navLabelHover: { color: colors.headerFg },
  navLabelActive: { color: colors.headerFg },
  navRule: { height: 2, width: '100%', borderRadius: 1, backgroundColor: 'transparent' },
  navRuleActive: { backgroundColor: colors.navActive },

  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radii.md,
    backgroundColor: colors.danger,
  },
  logoutActive: { backgroundColor: colors.dangerHover },
  logoutLabel: { color: colors.textOnPrimary, fontSize: 14, fontWeight: '700' },
});
