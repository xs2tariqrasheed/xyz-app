import { Link, useGlobalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandTagline } from '@/components/brand/BrandTagline';
import { XyzLogo } from '@/components/brand/XyzLogo';
import { NAV_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { breakpoints, colors, headerMaxWidth, radii, shadowValues, space } from '@/theme';

import { MenuButton } from './MenuButton';
import { NavDrawer } from './NavDrawer';
import { NavIcon } from './NavIcon';
import { isNavItemActive, NAV_ITEMS, type NavLocation } from './navItems';
import { NavMenu } from './NavMenu';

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
  const { page } = useGlobalSearchParams<{ page?: string }>();
  const location: NavLocation = { pathname, websitePage: page };
  const [menuOpen, setMenuOpen] = useState(false);
  /** The inline nav's open dropdown — one at a time. */
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const { status, signOut } = useAuth();

  const inlineNav = width >= breakpoints.nav;
  // A smaller lockup on phones keeps the compact header short.
  const taglineSize = inlineNav ? 15 : 13;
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
                {/* The sign-in screens' lockup: the same logo, its tagline underneath. */}
                <XyzLogo size={inlineNav ? 60 : 52} />
                <BrandTagline size={taglineSize} tone="onDark" />
              </View>
            )}
          </Pressable>
        </Link>

        {inlineNav ? (
          <View style={styles.nav}>
            <View style={styles.links}>
              {NAV_ITEMS.map((item) => {
                const active = isNavItemActive(item, location);

                if (item.kind === 'menu') {
                  return (
                    <NavMenu
                      key={item.key}
                      item={item}
                      active={active}
                      location={location}
                      open={openDropdown === item.key}
                      onOpenChange={(open) =>
                        setOpenDropdown((current) => (open ? item.key : current === item.key ? null : current))
                      }
                    />
                  );
                }

                return (
                  <Link key={item.key} href={item.href} asChild>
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

      <NavDrawer visible={drawerOpen} onClose={() => setMenuOpen(false)} location={location} />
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
    paddingHorizontal: space.lg,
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
  innerBar: { gap: space.lg },

  brand: { alignItems: 'center', gap: 2, flexShrink: 0 },
  brandPressed: { opacity: 0.8 },

  nav: { flexDirection: 'row', alignItems: 'center', gap: space.lg, flexShrink: 1 },
  links: { flexDirection: 'row', alignItems: 'center', gap: space.md, flexShrink: 1 },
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
