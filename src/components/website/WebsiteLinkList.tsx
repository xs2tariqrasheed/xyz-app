import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Alert } from '@/components/ui/Alert';
import { ChevronGlyph } from '@/components/ui/Glyph';
import { useOpenWebsite } from '@/hooks/useOpenWebsite';
import { isWebsiteTargetAvailable, websiteTargetLabel, type WebsiteTarget } from '@/services/website';
import { colors, radii, shadowValues, space } from '@/theme';

export type WebsiteLinkListProps = {
  title: string;
  links: readonly WebsiteTarget[];
  style?: StyleProp<ViewStyle>;
};

/**
 * A card of marketing-site pages, each opened in the app's website screen.
 * Pages whose URL is unset are dropped, and the card with them when none is left.
 */
export function WebsiteLinkList({ title, links, style }: WebsiteLinkListProps) {
  const [failure, setFailure] = useState<string | null>(null);
  const openWebsite = useOpenWebsite();

  const shown = links.filter(isWebsiteTargetAvailable);
  if (shown.length === 0) return null;

  const open = (link: WebsiteTarget) => {
    setFailure(null);
    void openWebsite(link).then(setFailure);
  };

  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>{title}</Text>

      {failure ? <Alert tone="danger" message={failure} style={styles.alert} /> : null}

      {shown.map((link, index) => (
        <Pressable
          key={link.page}
          accessibilityRole="link"
          accessibilityLabel={websiteTargetLabel(link)}
          onPress={() => open(link)}
        >
          {({ pressed }) => (
            <View style={[styles.row, index > 0 ? styles.rowDivided : null, pressed ? styles.pressed : null]}>
              <Text style={styles.label}>{websiteTargetLabel(link)}</Text>
              <ChevronGlyph direction="right" color={colors.textMuted} size={7} />
            </View>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    paddingHorizontal: space.lg,
    paddingBottom: space.sm,
    boxShadow: shadowValues.sm,
  },
  title: {
    color: colors.textTitle,
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: space.md,
  },
  alert: { marginBottom: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.md,
  },
  rowDivided: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { opacity: 0.6 },
  label: { flex: 1, color: colors.textStrong, fontSize: 14, fontWeight: '500' },
});
