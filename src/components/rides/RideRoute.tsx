import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { RouteStopGlyph } from '@/components/ui/RouteStopGlyph';
import { RIDES_MESSAGES } from '@/constants/messages';
import { colors, radii, routeStop, space, type RouteStop } from '@/theme';

export type RideRouteProps = {
  pickup: string;
  destination: string;
  style?: StyleProp<ViewStyle>;
};

/** Pickup over destination, joined by the rail — one ride's route. */
export function RideRoute({ pickup, destination, style }: RideRouteProps) {
  return (
    <View style={[styles.route, style]}>
      <Leg label={RIDES_MESSAGES.PICKUP} value={pickup} stop="pickup" />
      <View style={styles.legLine} />
      <Leg label={RIDES_MESSAGES.DESTINATION} value={destination} stop="dropoff" />
    </View>
  );
}

function Leg({ label, value, stop }: { label: string; value: string; stop: RouteStop }) {
  return (
    <View style={styles.leg}>
      <View style={[styles.legPin, { backgroundColor: routeStop[stop].bg }]}>
        <RouteStopGlyph stop={stop} size={14} />
      </View>
      <View style={styles.legText}>
        <Text style={styles.legLabel}>{label}</Text>
        <Text style={styles.legValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  route: { gap: 2 },
  leg: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  legPin: {
    width: 26,
    height: 26,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legText: { flex: 1, gap: 1 },
  legLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  legValue: { color: colors.textStrong, fontSize: 14, lineHeight: 19 },
  legLine: {
    width: 1,
    height: space.md,
    marginLeft: 13,
    backgroundColor: colors.borderStrong,
  },
});
