import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { XyzLogo } from '@/components/brand/XyzLogo';
import { NAV_MESSAGES } from '@/constants/messages';
import { brand, breakpoints, colors, space } from '@/theme';

/**
 * A script face for the tagline, from the fonts each platform already ships:
 * Snell Roundhand on Apple devices, Android's built-in `cursive`, and the
 * nearest script a desktop browser has.
 */
const TAGLINE_FONT = Platform.select({
  ios: 'Snell Roundhand',
  android: 'cursive',
  default: "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive",
});

export type AuthBrandProps = {
  /** The form's name, e.g. "Log in". */
  title: string;
};

/** The top of a signed-out form: the hex logo and its tagline over the form's heading. */
export function AuthBrand({ title }: AuthBrandProps) {
  const { width } = useWindowDimensions();
  const wide = width >= breakpoints.md;

  return (
    <View style={styles.root}>
      <View style={styles.lockup}>
        <XyzLogo size={wide ? 96 : 84} />
        <Text style={[styles.tagline, wide ? styles.taglineWide : null]}>{NAV_MESSAGES.TAGLINE}</Text>
      </View>
      <Text accessibilityRole="header" style={[styles.title, wide ? styles.titleWide : null]}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space.md },
  lockup: { alignItems: 'center', gap: space.xs },
  tagline: {
    color: brand.logoMark,
    fontFamily: TAGLINE_FONT,
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
  },
  taglineWide: { fontSize: 26, lineHeight: 34 },
  title: {
    color: colors.primary[700],
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  titleWide: { fontSize: 28, lineHeight: 34 },
});
