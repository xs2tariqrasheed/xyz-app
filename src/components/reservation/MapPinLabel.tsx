import { StyleSheet, Text, View } from 'react-native';

import { RouteStopGlyph } from '@/components/ui/RouteStopGlyph';
import { colors, radii, routeStop, space, type RouteStop } from '@/theme';

export type MapPinLabelProps = {
  label: string;
  /** Which end of the ride the pin marks — sets its icon and colour. */
  stop: RouteStop;
};

/**
 * A map pin that says what it marks ("Pickup", "Drop-off"): a coloured pill
 * holding that end's icon and name, with a short stem whose tip sits on the
 * point. Drawn as a marker's custom view on iOS / Android and as the
 * stand-in's endpoints; the web map draws the same shape as an SVG icon
 * (`RouteMapView.web.tsx`).
 */
export function MapPinLabel({ label, stop }: MapPinLabelProps) {
  const color = routeStop[stop].fg;

  return (
    <View style={styles.root}>
      <View style={[styles.pill, { backgroundColor: color }]}>
        <RouteStopGlyph stop={stop} color={colors.textOnPrimary} size={12} />
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <View style={[styles.stem, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.textOnPrimary,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
  },
  label: { color: colors.textOnPrimary, fontSize: 12, fontWeight: '800' },
  stem: { width: 3, height: 8, marginTop: -1, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
});
