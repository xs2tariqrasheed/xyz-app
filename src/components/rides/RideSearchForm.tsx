import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HISTORY_QUICK_PICKS } from '@/components/ui/CalendarPicker';
import { DateField } from '@/components/ui/DateField';
import { CardGlyph } from '@/components/ui/Glyph';
import { SelectField } from '@/components/ui/SelectField';
import { RIDES_MESSAGES } from '@/constants/messages';
import { HISTORY_REACH_DAYS, PAYMENT_METHOD_FILTERS, type PaymentMethodFilter } from '@/services/rides';
import { breakpoints, colors, radii, shadowValues, space } from '@/theme';
import { addDays, startOfDay } from '@/utils/datetime';

export type RideSearchFormValue = {
  from: Date;
  to: Date;
  paymentMethod: PaymentMethodFilter;
};

export type RideSearchFormProps = {
  value: RideSearchFormValue;
  onChange: (next: RideSearchFormValue) => void;
  onSubmit: () => void;
  /** Puts the filters back to their defaults and runs that search. Omit to hide Reset. */
  onReset?: () => void;
  /** False while the filters and the last search are already the defaults. */
  canReset?: boolean;
  /** "Now" — the calendar's today marker and the ceiling on the from date. */
  today: Date;
  /** Earliest bookable history. Rides older than this are not kept. */
  earliest: Date;
  searching?: boolean;
};

/** The filter bar: a date range, a payment method, and the search and reset actions. */
export function RideSearchForm({
  value,
  onChange,
  onSubmit,
  onReset,
  canReset,
  today,
  earliest,
  searching,
}: RideSearchFormProps) {
  const { width } = useWindowDimensions();
  const twoUp = width >= breakpoints.sm;
  const wide = width >= breakpoints.md;

  const invalidRange = value.from.getTime() > value.to.getTime();
  // From: back to `earliest`, up to today. To: from the from date up to the
  // same reach ahead (reverse-engineer-guide/26 §11).
  const latest = addDays(startOfDay(today), HISTORY_REACH_DAYS);
  // The basis is a *width* only while the fields sit in a row. Left on in the
  // stacked layout it would become a 220px-tall main axis for every field.
  const fieldStyle = twoUp ? styles.field : null;

  const patch = (next: Partial<RideSearchFormValue>) => onChange({ ...value, ...next });

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{RIDES_MESSAGES.SEARCH_TITLE}</Text>

      <View style={[styles.fields, twoUp ? styles.fieldsRow : null]}>
        <DateField
          style={fieldStyle}
          label={RIDES_MESSAGES.FROM_DATE}
          value={value.from}
          onChange={(from) => patch({ from })}
          today={today}
          minDate={earliest}
          maxDate={today}
          quickPicks={HISTORY_QUICK_PICKS}
          sheetTitle={RIDES_MESSAGES.FROM_DATE}
        />
        <DateField
          style={fieldStyle}
          label={RIDES_MESSAGES.TO_DATE}
          value={value.to}
          onChange={(to) => patch({ to })}
          today={today}
          minDate={value.from}
          maxDate={latest}
          quickPicks={HISTORY_QUICK_PICKS}
          sheetTitle={RIDES_MESSAGES.TO_DATE}
        />
        <SelectField
          style={fieldStyle}
          label={RIDES_MESSAGES.PAYMENT_METHOD}
          value={value.paymentMethod}
          options={PAYMENT_METHOD_FILTERS}
          onChange={(paymentMethod) => patch({ paymentMethod })}
          icon={<CardGlyph />}
          sheetTitle={RIDES_MESSAGES.PAYMENT_METHOD}
        />
      </View>

      {invalidRange ? (
        <Text style={styles.error}>{RIDES_MESSAGES.SEARCH_RANGE_INVALID}</Text>
      ) : null}

      <View style={[styles.actions, wide ? styles.actionsWide : null]}>
        {onReset ? (
          <Button
            label={RIDES_MESSAGES.RESET}
            variant="outline"
            size="lg"
            disabled={!canReset || searching}
            onPress={onReset}
            style={wide ? null : styles.actionReset}
          />
        ) : null}
        <Button
          label={searching ? RIDES_MESSAGES.SEARCHING : RIDES_MESSAGES.SEARCH}
          size="lg"
          disabled={invalidRange || searching}
          onPress={onSubmit}
          style={wide ? null : onReset ? styles.actionSearch : styles.actionFull}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    padding: space.lg,
    gap: space.lg,
    boxShadow: shadowValues.sm,
  },
  title: { color: colors.textHeading, fontSize: 17, fontWeight: '700' },

  fields: { gap: space.md },
  // Wraps rather than squeezing: three controls sit inline on a desktop, the
  // two dates pair up on a large phone, and everything stacks below that.
  fieldsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  field: { flexGrow: 1, flexShrink: 1, flexBasis: 220 },

  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },

  actions: { flexDirection: 'row', gap: space.md },
  actionsWide: { justifyContent: 'flex-end' },
  actionFull: { flex: 1 },
  // Phones and small tablets: Reset takes a quarter of the row, Search the rest.
  // Reset's padding is trimmed so its label still fits that narrow quarter.
  actionReset: { flex: 1, paddingHorizontal: space.sm },
  actionSearch: { flex: 3 },
});
