import Svg, { Path } from 'react-native-svg';

import { routeStop, type RouteStop } from '@/theme';

export type { RouteStop } from '@/theme';

export type RouteStopGlyphProps = {
  color?: string;
  size?: number;
};

/**
 * The pickup and drop-off icons, drawn in a 24 × 24 box. The web map builds
 * its marker SVG from the same paths (`RouteMapView.web.tsx`), so every
 * screen and every platform shows the same two shapes.
 */
export const ROUTE_STOP_VIEW_BOX = 24;

export const ROUTE_STOP_PATHS: Record<RouteStop, string> = {
  /** Map pin with a hole at its centre (fill-rule evenodd). */
  pickup:
    'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Zm0 4.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z',
  /** Finish flag: a pole and a swallow-tailed pennant. */
  dropoff:
    'M5 3a1 1 0 0 1 2 0v18a1 1 0 0 1-2 0V3Zm2 .5h11.3c.75 0 1.2.85.78 1.48L16.6 8.75l2.48 3.77c.42.63-.03 1.48-.78 1.48H7V3.5Z',
};

/** Where the ride starts: a filled map pin. */
export function PickupGlyph({ color = routeStop.pickup.fg, size = 16 }: RouteStopGlyphProps) {
  return <RouteStopGlyph stop="pickup" color={color} size={size} />;
}

/** Where the ride ends: a finish flag. */
export function DropoffGlyph({ color = routeStop.dropoff.fg, size = 16 }: RouteStopGlyphProps) {
  return <RouteStopGlyph stop="dropoff" color={color} size={size} />;
}

/** The icon for one end of a ride, in that end's colour unless `color` says otherwise. */
export function RouteStopGlyph({ stop, color, size = 16 }: RouteStopGlyphProps & { stop: RouteStop }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${ROUTE_STOP_VIEW_BOX} ${ROUTE_STOP_VIEW_BOX}`}>
      <Path d={ROUTE_STOP_PATHS[stop]} fill={color ?? routeStop[stop].fg} fillRule="evenodd" />
    </Svg>
  );
}
