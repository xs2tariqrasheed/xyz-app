import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { PassengerRideInfoValue } from '@/components/reservation/PassengerRideInfoSection';
import type { LegDetails, RideAddressInfoValue } from '@/components/reservation/RideAddressInfoSection';
import { MapPinLabel } from '@/components/reservation/MapPinLabel';
import { EditLink, previewCardStyles } from '@/components/reservation/preview/PreviewParts';
import { RouteMap } from '@/components/reservation/RouteMap';
import { Badge } from '@/components/ui/Badge';
import { CalendarGlyph, ClockGlyph } from '@/components/ui/Glyph';
import { PREVIEW_MESSAGES, RESERVATION_MESSAGES, ROUTE_MAP_MESSAGES } from '@/constants/messages';
import { useRoute } from '@/hooks/useRoute';
import { AIRPORT_PICKUP_OPTIONS } from '@/services/reservation';
import { breakpoints, colors, space } from '@/theme';
import { formatFullDate, formatTime } from '@/utils/datetime';

export type TripCardProps = {
  info: PassengerRideInfoValue;
  addresses: RideAddressInfoValue;
  /** Opens the step with the date and time. */
  onEditWhen: () => void;
  /** Opens the step with the addresses. */
  onEditRoute: () => void;
};

/**
 * The top of the Preview: when the ride is, where it starts and ends, and the
 * route on the map with its distance and drive time.
 */
export function TripCard({ info, addresses, onEditWhen, onEditRoute }: TripCardProps) {
  const { width } = useWindowDimensions();
  const sideBySide = width >= breakpoints.md;
  const { route, loading, error } = useRoute(addresses.pickup, addresses.destination);

  return (
    <View style={[previewCardStyles.card, styles.card]}>
      <View style={styles.when}>
        {info.isLive ? (
          <View style={styles.whenItems}>
            <Badge label={RESERVATION_MESSAGES.LIVE_BADGE} tone="accent" pulse />
            <Text style={styles.whenText}>{PREVIEW_MESSAGES.READY_NOW}</Text>
            <View style={styles.whenItem}>
              <ClockGlyph size={16} />
              <Text style={styles.whenSub}>
                {PREVIEW_MESSAGES.EST_PICKUP} {formatTime(info.estimatedTime)}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.whenItems}>
            <View style={styles.whenItem}>
              <CalendarGlyph size={16} />
              <Text style={styles.whenText}>{formatFullDate(info.date)}</Text>
            </View>
            <View style={styles.whenItem}>
              <ClockGlyph size={16} />
              <Text style={styles.whenText}>{formatTime(info.time)}</Text>
            </View>
          </View>
        )}
        <EditLink label={PREVIEW_MESSAGES.EDIT} context={PREVIEW_MESSAGES.WHEN_CONTEXT} onPress={onEditWhen} />
      </View>

      <View style={styles.divider} />

      <View style={[styles.routeArea, sideBySide ? styles.routeAreaWide : null]}>
        <View style={[styles.stops, sideBySide ? styles.half : null]}>
          <Stop
            tag={ROUTE_MAP_MESSAGES.PICKUP}
            tagColor={colors.success}
            place={addresses.pickup}
            notes={addresses.pickupNotes}
            leg={addresses.pickupLeg}
            airport={pickupAirportLine(addresses.pickupLeg)}
            connector
          />
          <Stop
            tag={ROUTE_MAP_MESSAGES.DROPOFF}
            tagColor={colors.danger}
            place={addresses.destination}
            notes={addresses.destinationNotes}
            leg={addresses.destinationLeg}
            airport={dropoffAirportLine(addresses.destinationLeg)}
          />
        </View>

        <View style={sideBySide ? styles.half : null}>
          <RouteMap
            origin={addresses.pickup}
            destination={addresses.destination}
            route={route}
            loading={loading}
            error={error}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <EditLink label={PREVIEW_MESSAGES.EDIT_ROUTE} onPress={onEditRoute} />
      </View>
    </View>
  );
}

/** One end of the ride: its tag, the address, and anything the driver needs to know there. */
function Stop({
  tag,
  tagColor,
  place,
  notes,
  leg,
  airport,
  connector,
}: {
  tag: string;
  tagColor: string;
  place: RideAddressInfoValue['pickup'];
  notes: string;
  leg: LegDetails;
  airport: string;
  connector?: boolean;
}) {
  const directions = notes.trim();
  const unmatched = leg.zone.status === 'unmatched' && leg.acknowledged;

  return (
    <View style={styles.stop}>
      <View style={styles.rail}>
        <MapPinLabel label={tag} color={tagColor} />
        {connector ? <View style={styles.connector} /> : null}
      </View>
      <View style={[styles.stopText, connector ? styles.stopTextSpaced : null]}>
        <Text style={styles.primary}>{place?.primary ?? ''}</Text>
        {place?.secondary ? <Text style={styles.secondary}>{place.secondary}</Text> : null}
        {airport ? <Text style={styles.detail}>{airport}</Text> : null}
        {directions ? (
          <Text style={styles.detail}>
            <Text style={styles.detailLabel}>{PREVIEW_MESSAGES.DIRECTIONS}: </Text>
            {directions}
          </Text>
        ) : null}
        {unmatched ? <Text style={styles.warning}>{PREVIEW_MESSAGES.DISPATCH_WILL_CONFIRM}</Text> : null}
      </View>
    </View>
  );
}

const joinFilled = (parts: readonly string[]) => parts.map((part) => part.trim()).filter(Boolean).join(' · ');

function pickupAirportLine(leg: LegDetails): string {
  if (leg.place?.kind !== 'airport') return '';
  const { airline, flightNumber, pickupOption } = leg.airport;
  const option = AIRPORT_PICKUP_OPTIONS.find((item) => item.value === pickupOption)?.label ?? '';
  return joinFilled([airline, flightNumber ? `${RESERVATION_MESSAGES.FLIGHT_LABEL} ${flightNumber}` : '', option]);
}

function dropoffAirportLine(leg: LegDetails): string {
  if (leg.place?.kind !== 'airport') return '';
  const { airline, flightNumber, terminal, flyingTo } = leg.airport;
  return joinFilled([
    airline,
    flightNumber ? `${RESERVATION_MESSAGES.FLIGHT_LABEL} ${flightNumber}` : '',
    terminal ? `${RESERVATION_MESSAGES.TERMINAL_LABEL} ${terminal}` : '',
    flyingTo ? `${RESERVATION_MESSAGES.DESTINATION_CITY_LABEL} ${flyingTo}` : '',
  ]);
}

const styles = StyleSheet.create({
  card: { gap: space.lg },

  when: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  whenItems: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.lg, rowGap: space.sm },
  whenItem: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  whenText: { color: colors.textHeading, fontSize: 16, fontWeight: '700' },
  whenSub: { color: colors.textBody, fontSize: 14, fontWeight: '600' },

  divider: { height: 1, backgroundColor: colors.border },

  routeArea: { gap: space.lg },
  routeAreaWide: { flexDirection: 'row', alignItems: 'flex-start' },
  half: { flex: 1 },

  stops: { gap: 0 },
  stop: { flexDirection: 'row', gap: space.md },
  rail: { width: 76, alignItems: 'center' },
  connector: {
    flex: 1,
    minHeight: space.lg,
    marginVertical: space.xs,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  stopText: { flex: 1, gap: 2, paddingTop: 2 },
  stopTextSpaced: { paddingBottom: space.lg },
  primary: { color: colors.textHeading, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  secondary: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  detail: { color: colors.textBody, fontSize: 13, lineHeight: 18, marginTop: 2 },
  detailLabel: { color: colors.textMuted, fontWeight: '700' },
  warning: { color: colors.warning, fontSize: 13, fontWeight: '600', marginTop: 2 },

  footer: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: -space.sm },
});
