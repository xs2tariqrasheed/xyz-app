import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { COMMON_MESSAGES } from '@/constants/messages';
import { breakpoints, colors, space } from '@/theme';

/** Stands in for a field the booking system left blank. */
export const EMPTY_VALUE = '—';

export type InfoRowProps = {
  label: string;
  /** Plain value. Blank, `null` or `undefined` renders `emptyLabel`, muted. */
  value?: string | number | null;
  /** What a blank value shows; a muted dash unless the screen says otherwise. */
  emptyLabel?: string;
  /** Rich value — a badge, a link — rendered instead of `value`. */
  children?: React.ReactNode;
};

/** A gateway record field: a blank value shows "not available" (gateway data, CLAUDE.md). */
export function RecordRow(props: InfoRowProps) {
  return <InfoRow emptyLabel={COMMON_MESSAGES.NOT_AVAILABLE} {...props} />;
}

/** Below `sm` the rows read as a ruled list; from `sm` up, as the classic `Label : value` columns. */
function useCompact(): boolean {
  const { width } = useWindowDimensions();
  return width < breakpoints.sm;
}

/**
 * One `Label : value` line.
 *
 * Mobile first: on a phone the label sits beside its value in a ruled list,
 * so a long card stays short; once there is width for it the label becomes the
 * classic right-aligned column with a colon.
 */
export function InfoRow({ label, value, emptyLabel = EMPTY_VALUE, children }: InfoRowProps) {
  const compact = useCompact();

  const text = value == null ? '' : String(value).trim();
  const empty = !children && text.length === 0;

  return (
    <View style={compact ? styles.rowCompact : styles.rowInline}>
      <Text style={compact ? styles.labelCompact : styles.labelInline}>
        {label}
        {compact ? '' : ' :'}
      </Text>
      <View style={compact ? styles.valueCompact : styles.valueInline}>
        {children ?? (
          <Text style={[styles.text, empty ? styles.textEmpty : null]}>
            {empty ? emptyLabel : text}
          </Text>
        )}
      </View>
    </View>
  );
}

/** A stack of rows. Used on its own, or as one column of `InfoColumns`. */
export function InfoList({ children }: { children: React.ReactNode }) {
  const compact = useCompact();

  if (!compact) return <View style={styles.list}>{children}</View>;

  // Every compact row draws a rule above itself; the clip hides the first one,
  // so rules only ever fall *between* rows, however the rows are composed.
  return (
    <View style={styles.ruledClip}>
      <View style={styles.ruled}>{children}</View>
    </View>
  );
}

export type InfoColumnsProps = {
  left: React.ReactNode;
  right: React.ReactNode;
  /** Draws the rule between the two columns, as the billing panel does. */
  divider?: boolean;
};

/**
 * Two columns of rows side by side, collapsing to one continuous list on a
 * phone — the reading order is the same either way.
 */
export function InfoColumns({ left, right, divider }: InfoColumnsProps) {
  const { width } = useWindowDimensions();
  const twoUp = width >= breakpoints.md;
  const compact = width < breakpoints.sm;

  if (compact) {
    // One ruled list: the rule between the halves matches the rules between rows.
    return (
      <View>
        {left}
        <View style={styles.rowRule} />
        {right}
      </View>
    );
  }

  if (!twoUp) {
    return (
      <View style={styles.list}>
        {left}
        {divider ? <View style={styles.stackedRule} /> : null}
        {right}
      </View>
    );
  }

  return (
    <View style={styles.columns}>
      <View style={styles.column}>{left}</View>
      {divider ? <View style={styles.rule} /> : null}
      <View style={styles.column}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },

  // Phone: a ruled two-column list.
  ruledClip: { overflow: 'hidden' },
  ruled: { marginTop: -1 },
  rowCompact: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    paddingVertical: space.sm + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  labelCompact: { flex: 2, color: colors.textMuted, fontSize: 13, fontWeight: '600', lineHeight: 20 },
  valueCompact: { flex: 3 },
  rowRule: { height: 1, backgroundColor: colors.border },

  // Wider: label column with a colon beside the value column.
  rowInline: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  // The label column is a shade narrower than the value column, so the colons
  // line up without squeezing longer values onto a second line.
  labelInline: { flex: 0.9, textAlign: 'right', color: colors.textBody, fontSize: 13, fontWeight: '600' },
  valueInline: { flex: 1.1 },

  text: { color: colors.textStrong, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  textEmpty: { color: colors.textDisabled, fontWeight: '400' },

  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: space.lg },
  column: { flex: 1, gap: space.md },
  rule: { alignSelf: 'stretch', width: 1, backgroundColor: colors.border },
  stackedRule: { height: 1, backgroundColor: colors.border },
});
