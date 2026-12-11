import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandTagline } from '@/components/brand/BrandTagline';
import { XyzLogo } from '@/components/brand/XyzLogo';
import { ChevronGlyph } from '@/components/ui/Glyph';
import { LEGAL_LINKS } from '@/components/website/footerLinks';
import { WebsiteTextLinks } from '@/components/website/WebsiteTextLinks';
import { NAV_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { useOpenWebsite } from '@/hooks/useOpenWebsite';
import { websiteTargetLabel } from '@/services/website';
import { colors, radii, space } from '@/theme';

import { NavIcon } from './NavIcon';
import { isNavItemActive, menuHoldsPage, NAV_ITEMS, type NavLocation } from './navItems';

const useNative = Platform.OS !== 'web';
const MAX_WIDTH = 320;

export type NavDrawerProps = {
  visible: boolean;
  onClose: () => void;
  /** Where the customer is, so the open drawer marks the page they are on. */
  location: NavLocation;
};

/**
 * Side drawer for phones and tablets.
 *
 * Stays mounted through the closing animation — unmounting on `visible=false`
 * would snap the panel away instead of sliding it out.
 */
export function NavDrawer({ visible, onClose, location }: NavDrawerProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const openWebsite = useOpenWebsite();
  const { status, signOut } = useAuth();
  /** The menu expanded in place (About, Rates, Contact Us) — the one holding the current page to start with. */
  const [expanded, setExpanded] = useState<string | null>(
    () => NAV_ITEMS.find((item) => item.kind === 'menu' && menuHoldsPage(item, location))?.key ?? null,
  );

  const [progress] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);

  // Adjusting state during render on a prop change, rather than in an effect:
  // the panel has to outlive `visible` long enough to slide back out.
  if (wasVisible !== visible) {
    setWasVisible(visible);
    setClosing(!visible);
  }

  const mounted = visible || closing;

  useEffect(() => {
    if (!mounted) return;
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 240 : 180,
      useNativeDriver: useNative,
    }).start(({ finished }) => {
      if (finished && !visible) setClosing(false);
    });
  }, [visible, mounted, progress]);

  if (!mounted) return null;

  const panelWidth = Math.min(MAX_WIDTH, width * 0.84);

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={NAV_MESSAGES.CLOSE_MENU}
            style={StyleSheet.absoluteFill}
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.panel,
            {
              width: panelWidth,
              paddingTop: insets.top + space.lg,
              paddingBottom: insets.bottom + space.lg,
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-panelWidth, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.panelHeader}>
            <View style={styles.brand}>
              <XyzLogo size={72} />
              <BrandTagline size={17} tone="onDark" />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={NAV_MESSAGES.CLOSE_MENU}
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed ? styles.closePressed : null]}
            >
              <Text style={styles.closeGlyph}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.eyebrow}>{NAV_MESSAGES.MENU}</Text>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.list}
            contentContainerStyle={styles.items}
          >
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(item, location);

              if (item.kind === 'menu') {
                const open = expanded === item.key;

                return (
                  <View key={item.key}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: open, selected: active }}
                      aria-expanded={open}
                      onPress={() => setExpanded(open ? null : item.key)}
                      style={({ pressed }) => [
                        styles.item,
                        active ? styles.itemActive : null,
                        pressed && !active ? styles.itemPressed : null,
                      ]}
                    >
                      <View style={[styles.itemBar, active ? styles.itemBarActive : null]} />
                      <NavIcon name={item.icon} color={active ? colors.navActive : colors.headerFg} />
                      <Text style={[styles.itemLabel, active ? styles.itemLabelActive : null]}>
                        {item.label}
                      </Text>
                      <ChevronGlyph
                        direction={open ? 'up' : 'down'}
                        color={active ? colors.navActive : colors.headerFgMuted}
                        size={7}
                      />
                    </Pressable>

                    {open ? (
                      <View style={styles.subItems}>
                        {item.links.map((link) => {
                          const current =
                            location.pathname === '/website' && location.websitePage === link.page;

                          return (
                            <Pressable
                              key={link.page}
                              accessibilityRole="link"
                              accessibilityLabel={websiteTargetLabel(link)}
                              accessibilityState={{ selected: current }}
                              onPress={() => {
                                onClose();
                                void openWebsite(link);
                              }}
                              style={({ pressed }) => [styles.subItem, pressed ? styles.itemPressed : null]}
                            >
                              <Text style={[styles.subItemLabel, current ? styles.itemLabelActive : null]}>
                                {websiteTargetLabel(link)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                  </View>
                );
              }

              return (
                <Pressable
                  key={item.key}
                  accessibilityRole="link"
                  accessibilityState={{ selected: active }}
                  aria-current={active ? 'page' : undefined}
                  onPress={() => {
                    onClose();
                    router.navigate(item.href);
                  }}
                  style={({ pressed }) => [
                    styles.item,
                    active ? styles.itemActive : null,
                    pressed && !active ? styles.itemPressed : null,
                  ]}
                >
                  <View style={[styles.itemBar, active ? styles.itemBarActive : null]} />
                  <NavIcon name={item.icon} color={active ? colors.navActive : colors.headerFg} />
                  <Text style={[styles.itemLabel, active ? styles.itemLabelActive : null]}>
                    {item.label}
                  </Text>
                  <ChevronGlyph
                    direction="right"
                    color={active ? colors.navActive : colors.headerFgMuted}
                    size={7}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          <WebsiteTextLinks links={LEGAL_LINKS} tone="dark" style={styles.legal} />

          <Text style={styles.footnote}>{NAV_MESSAGES.FOOTNOTE}</Text>

          {/* Pinned as the panel's last row, under everything else. */}
          {status === 'signedIn' ? (
            <View style={styles.logoutDivider}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  void signOut();
                }}
                style={({ pressed }) => [styles.logout, pressed ? styles.itemPressed : null]}
              >
                <View style={styles.itemBar} />
                <NavIcon name="logout" color={colors.navDanger} />
                <Text style={[styles.itemLabel, styles.logoutLabel]}>{NAV_MESSAGES.LOG_OUT}</Text>
              </Pressable>
            </View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },

  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.headerBg,
    paddingHorizontal: space.lg,
    borderTopRightRadius: radii.xl + 6,
    borderBottomRightRadius: radii.xl + 6,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  brand: { alignItems: 'center', gap: space.xs },
  close: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.headerControlBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePressed: { backgroundColor: colors.drawerClosePressed },
  closeGlyph: { color: colors.headerFg, fontSize: 13, fontWeight: '700', lineHeight: 16 },

  eyebrow: {
    color: colors.headerFgMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: space.xl,
    marginBottom: space.sm,
  },

  // Takes the free height, so the list scrolls and Log out stays at the bottom.
  list: { flex: 1 },
  items: { gap: 2, paddingBottom: space.lg },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radii.md,
    paddingRight: space.md,
    paddingVertical: space.md + 2,
  },
  itemActive: { backgroundColor: colors.drawerItemActive },
  itemPressed: { backgroundColor: colors.drawerItemPressed },
  itemBar: { width: 3, height: 20, borderRadius: 2, backgroundColor: 'transparent' },
  itemBarActive: { backgroundColor: colors.navActive },
  itemLabel: { flex: 1, color: colors.headerFg, fontSize: 15, fontWeight: '600' },
  itemLabelActive: { color: colors.navActive },

  // A menu's pages, indented under its label (past the bar and icon).
  subItems: { gap: 2, paddingLeft: space.xl + space.lg, paddingBottom: space.xs },
  subItem: { borderRadius: radii.md, paddingHorizontal: space.md, paddingVertical: space.sm + 2 },
  subItemLabel: { color: colors.headerFgMuted, fontSize: 14, fontWeight: '600' },

  legal: { alignItems: 'flex-start', paddingBottom: space.md },

  footnote: {
    color: colors.headerFgMuted,
    fontSize: 12,
    borderTopWidth: 1,
    borderTopColor: colors.drawerDivider,
    paddingTop: space.md,
  },

  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radii.md,
    paddingRight: space.md,
    paddingVertical: space.md + 2,
  },
  // The divider sits on a wrapper: on the rounded row itself the line would curve at its ends.
  logoutDivider: {
    marginTop: space.md,
    paddingTop: space.xs,
    borderTopWidth: 1,
    borderTopColor: colors.drawerDivider,
  },
  logoutLabel: { color: colors.navDanger },
});
