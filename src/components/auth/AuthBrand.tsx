import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BrandTagline } from '@/components/brand/BrandTagline';
import { XyzLogo } from '@/components/brand/XyzLogo';
import { breakpoints, colors, space } from '@/theme';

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
        <BrandTagline size={wide ? 26 : 22} style={styles.tagline} />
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
  tagline: { textAlign: 'center' },
  title: {
    color: colors.primary[700],
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  titleWide: { fontSize: 28, lineHeight: 34 },
});
