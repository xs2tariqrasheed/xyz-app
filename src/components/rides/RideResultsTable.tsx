import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { RECEIPTS_MESSAGES, RESERVATION_INFO_MESSAGES, RIDES_MESSAGES } from '@/constants/messages';
import {
  canAskAboutRide,
  canLeaveFeedback,
  hasReceipt,
  paymentLabel,
  type Ride,
} from '@/services/rides';
import { colors, radii, shadowValues, space } from '@/theme';
import { formatClockTime, formatFullDate } from '@/utils/datetime';

import { RideActionLink, type RideActionHandler } from './RideActionLink';
import { RideStatusBadge } from './RideStatusBadge';

export type RideResultsTableProps = {
  rides: readonly Ride[];
  onAction: RideActionHandler;
};

/**
 * Each column takes a share of the spare width (`weight`) but never drops
 * below what its content needs (`min`, in px). The minimums add up to 1096px,
 * just inside the page column (1100px less the border); `RideResults` only
 * shows the table once there is that much room.
 */
const COLUMNS = {
  // A ride number never wraps: room for its full bold width.
  rideNo: { weight: 1.15, min: 128 },
  passenger: { weight: 1.05, min: 104 },
  // The widest date ("Wed, 30 Sep 2026") on one line, the time under it.
  pickupDate: { weight: 1.2, min: 158 },
  // Addresses wrap at their spaces, so these give up width first.
  pickupLocation: { weight: 1.5, min: 124 },
  destination: { weight: 1.5, min: 124 },
  // Wide enough that the longest status pill ("IN PROGRESS") stays on one line.
  status: { weight: 1.1, min: 110 },
  payment: { weight: 0.95, min: 92 },
  voucher: { weight: 0.8, min: 84 },
  actions: { weight: 0.8, min: 84 },
  feedback: { weight: 0.85, min: 88 },
} as const;

type ColumnKey = keyof typeof COLUMNS;

function columnStyle(column: ColumnKey): ViewStyle {
  const { weight, min } = COLUMNS[column];
  return { flexGrow: weight, flexShrink: 1, flexBasis: 0, minWidth: min };
}

/** Desktop and tablet-landscape view of a result set. */
export function RideResultsTable({ rides, onAction }: RideResultsTableProps) {
  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        <HeaderCell label={RIDES_MESSAGES.COL_RIDE_NO} column="rideNo" />
        <HeaderCell label={RIDES_MESSAGES.COL_PASSENGER} column="passenger" />
        <HeaderCell label={RIDES_MESSAGES.COL_PICKUP_DATE} column="pickupDate" />
        <HeaderCell label={RIDES_MESSAGES.COL_PICKUP_LOCATION} column="pickupLocation" />
        <HeaderCell label={RIDES_MESSAGES.COL_DESTINATION} column="destination" />
        <HeaderCell label={RIDES_MESSAGES.COL_STATUS} column="status" />
        <HeaderCell label={RIDES_MESSAGES.COL_PAYMENT} column="payment" />
        <HeaderCell label={RIDES_MESSAGES.COL_VOUCHER} column="voucher" />
        <HeaderCell label={RIDES_MESSAGES.COL_ACTIONS} column="actions" />
        <HeaderCell label={RIDES_MESSAGES.FEEDBACK_COLUMN} column="feedback" />
      </View>

      {rides.map((ride, index) => (
        <View
          key={ride.id}
          // Zebra striping: on a ten-column row it is what keeps the eye on one
          // ride while scanning across.
          style={[styles.row, index % 2 === 1 ? styles.rowAlt : null]}
        >
          <View style={[styles.cell, columnStyle('rideNo')]}>
            <RideActionLink label={ride.id} strong onPress={() => onAction('view', ride)} />
          </View>
          <View style={[styles.cell, columnStyle('passenger')]}>
            <Text style={styles.cellText}>{ride.passengerName}</Text>
          </View>
          <View style={[styles.cell, columnStyle('pickupDate')]}>
            {/* The app's one date-time form, broken at its " · " to fit the column. */}
            <Text style={styles.cellText}>{formatFullDate(ride.pickupAt)}</Text>
            <Text style={styles.cellText}>{formatClockTime(ride.pickupAt)}</Text>
          </View>
          <View style={[styles.cell, columnStyle('pickupLocation')]}>
            <Text style={styles.cellText}>{ride.pickupLocation}</Text>
          </View>
          <View style={[styles.cell, columnStyle('destination')]}>
            <Text style={styles.cellText}>{ride.destination}</Text>
          </View>
          <View style={[styles.cell, columnStyle('status')]}>
            <RideStatusBadge
              status={ride.status}
              label={ride.statusLabel}
              onPress={ride.status === 'in-progress' ? () => onAction('track', ride) : undefined}
            />
          </View>
          <View style={[styles.cell, columnStyle('payment')]}>
            <Text style={[styles.cellText, styles.cellStrong]}>{paymentLabel(ride)}</Text>
          </View>
          <View style={[styles.cell, columnStyle('voucher')]}>
            {ride.canPrintVoucher ? (
              <RideActionLink label={RESERVATION_INFO_MESSAGES.VOUCHER} onPress={() => onAction('voucher', ride)} />
            ) : (
              <Text style={styles.cellEmpty}>—</Text>
            )}
          </View>
          <View style={[styles.cell, columnStyle('actions')]}>
            {ride.status === 'in-progress' ? (
              <RideActionLink label={RIDES_MESSAGES.TRACK_SHORT} onPress={() => onAction('track', ride)} />
            ) : null}
            {ride.canUpdate || ride.canCancel ? (
              <>
                {ride.canUpdate ? <RideActionLink label={RIDES_MESSAGES.MODIFY} onPress={() => onAction('modify', ride)} /> : null}
                {ride.canCancel ? (
                  <RideActionLink label={RIDES_MESSAGES.CANCEL} tone="danger" onPress={() => onAction('cancel', ride)} />
                ) : null}
                <RideActionLink label={RIDES_MESSAGES.ASK_SHORT} onPress={() => onAction('ask', ride)} />
              </>
            ) : canAskAboutRide(ride) ? (
              <RideActionLink label={RIDES_MESSAGES.ASK_SHORT} onPress={() => onAction('ask', ride)} />
            ) : hasReceipt(ride) ? (
              <RideActionLink label={RECEIPTS_MESSAGES.VIEW_SHORT} onPress={() => onAction('receipt', ride)} />
            ) : (
              <Text style={styles.cellEmpty}>—</Text>
            )}
          </View>
          <View style={[styles.cell, columnStyle('feedback')]}>
            {canLeaveFeedback(ride) ? (
              <RideActionLink label={RIDES_MESSAGES.FEEDBACK_SHORT} onPress={() => onAction('feedback', ride)} />
            ) : (
              <Text style={styles.cellEmpty}>—</Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

function HeaderCell({ label, column }: { label: string; column: ColumnKey }) {
  return (
    <View style={[styles.cell, columnStyle(column)]}>
      <Text style={styles.headerLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    boxShadow: shadowValues.sm,
  },

  headerRow: { flexDirection: 'row', backgroundColor: colors.primary[700] },
  headerLabel: {
    alignSelf: 'stretch',
    color: colors.headerFg,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowAlt: { backgroundColor: colors.surfaceSelected },

  cell: {
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    gap: 2,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  // Text fills its cell's width: a shrink-to-fit box can't get narrower than its
  // longest word, so a long name or street would spill into the next column.
  cellText: { alignSelf: 'stretch', color: colors.textStrong, fontSize: 13, lineHeight: 18 },
  cellStrong: { fontWeight: '700' },
  cellEmpty: { alignSelf: 'stretch', color: colors.textDisabled, fontSize: 13 },
});
