import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { breakpoints, colors, formMaxWidth, radii, shadowValues, space } from '@/theme';

import { AuthBrand } from './AuthBrand';

export type AuthCardProps = {
  /** Copy for the navy bar across the top of the card. Omitted when the page
   *  heading already names the form. */
  title?: string;
  /** The form's name, drawn under the logo at the top of the card. */
  heading?: string;
  children: React.ReactNode;
};

/**
 * The framed panel the signed-out forms sit in: a white body capped at
 * `formMaxWidth` and centred in its column, opening with the logo and the
 * form's heading (or under an optional navy bar).
 */
export function AuthCard({ title, heading, children }: AuthCardProps) {
  const { width } = useWindowDimensions();
  const roomy = width >= breakpoints.md;

  return (
    <View style={styles.card}>
      {title ? (
        <View style={styles.titleBar}>
          <Text style={styles.title}>{title}</Text>
        </View>
      ) : null}
      <View style={[styles.body, roomy ? styles.bodyRoomy : null]}>
        {heading ? <AuthBrand title={heading} /> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: formMaxWidth,
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    // Clips the title bar's square corners to the card's rounded ones.
    overflow: 'hidden',
    boxShadow: shadowValues.md,
  },
  titleBar: {
    backgroundColor: colors.headerBg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  title: { color: colors.headerFg, fontSize: 15, fontWeight: '700', lineHeight: 21 },
  body: { padding: space.lg, gap: space.lg },
  bodyRoomy: { paddingHorizontal: space.xxl, paddingVertical: space.xxl },
});
