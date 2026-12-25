import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BackButton } from '@/components/nav/BackButton';
import { useBackTarget } from '@/hooks/useBackTarget';
import { breakpoints, colors, space } from '@/theme';

export type PageHeadingProps = {
  /** The page's name, shown at the top of the page body. */
  title?: string;
  subtitle?: string;
  /** Sits at the end of the title row, e.g. the live-call badge. */
  trailing?: React.ReactNode;
  /**
   * The back button. Left out, it returns to the previous screen and shows its
   * name; a multi-step form passes its previous step instead; `false` hides it.
   */
  back?: { label: string; onPress: () => void } | false;
};

/**
 * The top of a page body: the way back, then the page's title row.
 * Renders nothing when there is neither a title nor a way back.
 */
export function PageHeading({ title, subtitle, trailing, back }: PageHeadingProps) {
  const { width } = useWindowDimensions();
  const wide = width >= breakpoints.md;
  const previousScreen = useBackTarget();
  const backTarget = back === undefined ? previousScreen : back || null;

  if (!title && !backTarget) return null;

  return (
    <View style={styles.root}>
      {backTarget ? <BackButton label={backTarget.label} onPress={backTarget.onPress} /> : null}

      {title ? (
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text accessibilityRole="header" style={[styles.title, wide ? styles.titleWide : null]}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {trailing}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.md },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: space.lg,
    rowGap: space.md,
  },
  titleText: { flexGrow: 1, flexShrink: 1, flexBasis: 220 },
  title: { color: colors.textTitle, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  titleWide: { fontSize: 26, lineHeight: 32 },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: space.xs },
});
