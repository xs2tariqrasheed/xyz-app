import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { EditLink, previewCardStyles } from '@/components/reservation/preview/PreviewParts';
import { PREVIEW_MESSAGES } from '@/constants/messages';
import { breakpoints, colors, radii, space } from '@/theme';

export type DetailGroup = {
  key: string;
  title: string;
  /** An avatar or a glyph for the leading well. */
  icon: React.ReactNode;
  /** The headline answer, e.g. the passenger's name. */
  primary: string;
  /** Further answers on one muted line, blanks left out. */
  secondary: readonly string[];
  onEdit: () => void;
};

/**
 * Every detail below the trip in one card: a row per group (passenger, vehicle,
 * payment, contact) with its answers summed up in a line or two and an Edit
 * link back to the step that owns them.
 */
export function DetailsCard({ groups }: { groups: readonly DetailGroup[] }) {
  const { width } = useWindowDimensions();
  const wide = width >= breakpoints.md;

  return (
    <View style={[previewCardStyles.card, styles.card]}>
      {groups.map((group, index) => {
        const secondary = group.secondary.map((part) => part.trim()).filter(Boolean).join(' · ');
        return (
          <View key={group.key} style={[styles.row, index > 0 ? styles.rowDivided : null]}>
            <View style={styles.icon}>{group.icon}</View>
            <View style={[styles.text, wide ? styles.textWide : null]}>
              <Text style={[styles.title, wide ? styles.titleWide : null]}>{group.title}</Text>
              <View style={styles.values}>
                <Text style={styles.primary}>{group.primary}</Text>
                {secondary ? <Text style={styles.secondary}>{secondary}</Text> : null}
              </View>
            </View>
            <EditLink label={PREVIEW_MESSAGES.EDIT} context={group.title} onPress={group.onEdit} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 0, paddingVertical: space.xs },

  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  rowDivided: { borderTopWidth: 1, borderTopColor: colors.border },

  icon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSelected,
    alignItems: 'center',
    justifyContent: 'center',
  },

  text: { flex: 1, gap: 2 },
  textWide: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  title: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  titleWide: { width: 170 },
  values: { flex: 1, gap: 1 },
  primary: { color: colors.textStrong, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  secondary: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
});
