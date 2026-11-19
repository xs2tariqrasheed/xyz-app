import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MapZoomControls } from '@/components/reservation/MapZoomControls';
import { framedPoints, isSinglePoint } from '@/components/reservation/routeMapPoints';
import { ADDRESS_FIELD_MESSAGES } from '@/constants/messages';
import { googleLibrary } from '@/services/googleMapsLoader';
import { ROUTE_STOP_PATHS, ROUTE_STOP_VIEW_BOX } from '@/components/ui/RouteStopGlyph';
import { colors, routeStop, type RouteStop } from '@/theme';
import type { LatLngPoint } from '@/utils/polyline';

import type { RouteMapViewProps } from './RouteMapView';

/**
 * The pickup-to-drop-off route on an interactive Google map in the browser,
 * through the Maps JavaScript API the web build already loads for address
 * search: drag to pan, pinch / ctrl + scroll / double-click to zoom, and the
 * shared + / − / fit buttons. iOS and Android use react-native-maps
 * (`RouteMapView.tsx`).
 */

type LatLngLiteral = { lat: number; lng: number };
type JsMap = {
  fitBounds: (bounds: { north: number; south: number; east: number; west: number }, padding?: number) => void;
  setCenter: (center: LatLngLiteral) => void;
  getZoom: () => number | undefined;
  setZoom: (zoom: number) => void;
};
type Overlay = { setMap: (map: JsMap | null) => void };
type PolylineClass = new (options: Record<string, unknown>) => Overlay;
type MarkerClass = new (options: Record<string, unknown>) => Overlay;
type MapsLibrary = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => JsMap;
  Polyline: PolylineClass;
};
type MarkerLibrary = { Marker: MarkerClass };
type PointClass = new (x: number, y: number) => unknown;
type SizeClass = new (width: number, height: number) => unknown;
type CoreLibrary = { Point: PointClass; Size: SizeClass };
/** The built map and the classes its overlays are drawn with. */
type BuiltMap = { map: JsMap; Polyline: PolylineClass; Marker: MarkerClass; Point: PointClass; Size: SizeClass };

/** `google.maps.SymbolPath.CIRCLE` — a plain dot, coloured like the pins elsewhere in the app. */
const CIRCLE = 0;
/** Room left around the route when it is framed. */
const FIT_PADDING = 48;
const MAX_ZOOM = 21;
/** Street level, for a frame that is a single point. */
const POINT_ZOOM = 16;

const toLiteral = (point: LatLngPoint): LatLngLiteral => ({ lat: point.latitude, lng: point.longitude });

/** Frames the points; with none there is nothing to frame, and one spot shows at street level. */
function fitTo(map: JsMap, points: readonly LatLngPoint[]) {
  if (points.length === 0) return;
  if (isSinglePoint(points)) {
    map.setCenter(toLiteral(points[0]));
    map.setZoom(POINT_ZOOM);
    return;
  }
  const lats = points.map((point) => point.latitude);
  const lngs = points.map((point) => point.longitude);
  map.fitBounds(
    { north: Math.max(...lats), south: Math.min(...lats), east: Math.max(...lngs), west: Math.min(...lngs) },
    FIT_PADDING,
  );
}

const NO_TRAIL: readonly LatLngPoint[] = [];

/** Pill height, stem length and the rough width of one 12 px bold character. */
const PILL_HEIGHT = 24;
const STEM_HEIGHT = 8;
const CHAR_WIDTH = 7.5;
const PILL_PADDING = 12;
const PILL_BORDER = 2;
/** The pickup / drop-off icon before the label, and the space after it. */
const ICON_SIZE = 12;
const ICON_GAP = 4;

const escapeXml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A pin that says what it marks ("Pickup", "Drop-off"): the same pill, icon
 * and stem as `MapPinLabel` on iOS / Android, drawn as an SVG icon whose tip
 * (bottom centre) sits on the point.
 */
function drawLabelPin(
  { map, Marker, Point, Size }: BuiltMap,
  point: LatLngPoint,
  title: string,
  label: string,
  stop: RouteStop,
): Overlay {
  const color = routeStop[stop].fg;
  const textWidth = label.length * CHAR_WIDTH;
  const width = Math.ceil(textWidth + ICON_SIZE + ICON_GAP + PILL_PADDING * 2);
  const iconScale = ICON_SIZE / ROUTE_STOP_VIEW_BOX;
  const iconTop = (PILL_HEIGHT - ICON_SIZE) / 2;
  const height = PILL_HEIGHT + STEM_HEIGHT;
  const inset = PILL_BORDER / 2;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect x="${width / 2 - 1.5}" y="${PILL_HEIGHT - 2}" width="3" height="${STEM_HEIGHT + 2}" rx="1.5" fill="${color}"/>`,
    `<rect x="${inset}" y="${inset}" width="${width - PILL_BORDER}" height="${PILL_HEIGHT - PILL_BORDER}" rx="${(PILL_HEIGHT - PILL_BORDER) / 2}" fill="${color}" stroke="${colors.textOnPrimary}" stroke-width="${PILL_BORDER}"/>`,
    `<path transform="translate(${PILL_PADDING} ${iconTop}) scale(${iconScale})" d="${ROUTE_STOP_PATHS[stop]}" fill="${colors.textOnPrimary}" fill-rule="evenodd"/>`,
    `<text x="${PILL_PADDING + ICON_SIZE + ICON_GAP + textWidth / 2}" y="${PILL_HEIGHT / 2}" dominant-baseline="central" text-anchor="middle" font-family="-apple-system, system-ui, sans-serif" font-size="12" font-weight="800" fill="${colors.textOnPrimary}">${escapeXml(label)}</text>`,
    '</svg>',
  ].join('');

  return new Marker({
    map,
    position: toLiteral(point),
    title,
    icon: {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
      size: new Size(width, height),
      scaledSize: new Size(width, height),
      anchor: new Point(width / 2, height),
    },
  });
}

/** A lettered dot, coloured like the pins elsewhere in the app (the car on Track your route). */
function drawPin(
  { map, Marker }: BuiltMap,
  point: LatLngPoint,
  title: string,
  label: string,
  color: string,
): Overlay {
  return new Marker({
    map,
    position: toLiteral(point),
    title,
    label: { text: label, color: colors.textOnPrimary, fontSize: '12px', fontWeight: '800' },
    icon: {
      path: CIRCLE,
      scale: 12,
      fillColor: color,
      fillOpacity: 1,
      strokeColor: colors.textOnPrimary,
      strokeWeight: 2,
    },
  });
}

export function RouteMapView({
  start,
  end,
  path,
  startTitle,
  endTitle,
  startLabel,
  endLabel,
  accessibilityLabel,
  trail = NO_TRAIL,
  car = null,
  carTitle = '',
}: RouteMapViewProps) {
  const containerRef = useRef<View>(null);
  const builtRef = useRef<BuiltMap | null>(null);
  // Bumped each time a map is built, so the car and trail are drawn onto the new one.
  const [mapVersion, setMapVersion] = useState(0);
  const route = { start, end, path, startTitle, endTitle, startLabel, endLabel, trail, car, carTitle };
  // The latest props, read by the map build, the overlays and the fit button.
  // Declared before the effects, so it is current when they run.
  const routeRef = useRef(route);
  useEffect(() => {
    routeRef.current = route;
  });

  // The map, the drive and its pins: rebuilt (and re-framed) only when the route itself changes.
  const routeKey = JSON.stringify([
    start,
    end,
    path.length,
    path[Math.floor(path.length / 2)] ?? null,
    startTitle,
    endTitle,
    startLabel,
    endLabel,
  ]);
  // The car and its trail: redrawn on the map as it is, keeping the customer's pan and zoom.
  const carKey = JSON.stringify([trail.length, trail[trail.length - 1] ?? null, car, carTitle]);

  useEffect(() => {
    // react-native-web renders a View as a DOM element, which is what the map mounts into.
    const element = containerRef.current as unknown as HTMLElement | null;
    if (!element) return;
    let cancelled = false;
    const overlays: Overlay[] = [];

    void (async () => {
      try {
        const { Map, Polyline } = await googleLibrary<MapsLibrary>('maps', ADDRESS_FIELD_MESSAGES.ROUTE_UNAVAILABLE);
        const { Marker } = await googleLibrary<MarkerLibrary>('marker', ADDRESS_FIELD_MESSAGES.ROUTE_UNAVAILABLE);
        const { Point, Size } = await googleLibrary<CoreLibrary>('core', ADDRESS_FIELD_MESSAGES.ROUTE_UNAVAILABLE);
        if (cancelled) return;
        const { start, end, path, startTitle, endTitle, startLabel, endLabel } = routeRef.current;

        const map = new Map(element, {
          // Our own + / − / fit buttons replace Google's, so the control matches iOS and Android.
          disableDefaultUI: true,
          clickableIcons: false,
          // The map sits in a scrolling form: one-finger drag and plain wheel keep scrolling the
          // page; two fingers / ctrl + wheel zoom the map.
          gestureHandling: 'cooperative',
          maxZoom: MAX_ZOOM,
        });
        const built = { map, Polyline, Marker, Point, Size };

        if (path.length > 1) {
          overlays.push(
            new Polyline({
              map,
              path: path.map(toLiteral),
              strokeColor: colors.primary[600],
              strokeOpacity: 1,
              strokeWeight: 5,
            }),
          );
        }
        if (start) overlays.push(drawLabelPin(built, start, startTitle, startLabel, 'pickup'));
        if (end) overlays.push(drawLabelPin(built, end, endTitle, endLabel, 'dropoff'));
        fitTo(map, framedPoints(routeRef.current));
        builtRef.current = built;
        setMapVersion((version) => version + 1);
      } catch {
        // The loader already logged why; the frame keeps its plain background.
      }
    })();

    return () => {
      cancelled = true;
      for (const overlay of overlays) overlay.setMap(null);
      builtRef.current = null;
    };
  }, [routeKey]);

  useEffect(() => {
    const built = builtRef.current;
    if (!built) return;
    const { trail, car, carTitle } = routeRef.current;
    const overlays: Overlay[] = [];
    if (trail.length > 1) {
      overlays.push(
        new built.Polyline({
          map: built.map,
          path: trail.map(toLiteral),
          strokeColor: colors.accent,
          strokeOpacity: 1,
          strokeWeight: 4,
        }),
      );
    }
    if (car) overlays.push(drawPin(built, car, carTitle, 'C', colors.accent));
    return () => {
      for (const overlay of overlays) overlay.setMap(null);
    };
  }, [carKey, mapVersion]);

  const zoomBy = (step: number) => {
    const map = builtRef.current?.map;
    if (!map) return;
    const zoom = map.getZoom() ?? 10;
    map.setZoom(Math.max(1, Math.min(MAX_ZOOM, zoom + step)));
  };

  return (
    <View style={styles.root} accessibilityLabel={accessibilityLabel}>
      <View ref={containerRef} style={StyleSheet.absoluteFill} />
      <MapZoomControls
        onZoomIn={() => zoomBy(1)}
        onZoomOut={() => zoomBy(-1)}
        onFit={() => {
          if (builtRef.current) fitTo(builtRef.current.map, framedPoints(routeRef.current));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
