import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

export type GlyphProps = {
  color?: string;
  size?: number;
};

/**
 * Small line icons, most drawn from plain views; the eye and the envelope are
 * SVG strokes (`react-native-svg`), since their curves don't build from boxes.
 *
 * The project ships no icon package (`expo-symbols` is SF Symbols, iOS only),
 * and these render pixel-identically on web, iOS and Android.
 */

export function CalendarGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const nub = { width: 1.6, height: 4, backgroundColor: color, borderRadius: 1 } as const;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2,
          left: 0,
          right: 0,
          bottom: 0,
          borderWidth: 1.6,
          borderColor: color,
          borderRadius: 4,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 2,
          left: 0,
          right: 0,
          height: 4.5,
          backgroundColor: color,
          borderTopLeftRadius: 3,
          borderTopRightRadius: 3,
        }}
      />
      <View style={[nub, { position: 'absolute', top: 0, left: size * 0.22 }]} />
      <View style={[nub, { position: 'absolute', top: 0, right: size * 0.22 }]} />
    </View>
  );
}

export function ClockGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const centre = size / 2;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.6,
        borderColor: color,
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: 1.6,
          height: size * 0.3,
          left: centre - 2.4,
          top: centre - size * 0.3 - 1.6,
          backgroundColor: color,
          borderRadius: 1,
        }}
      />
      <View
        style={{
          position: 'absolute',
          height: 1.6,
          width: size * 0.24,
          left: centre - 2.4,
          top: centre - 3.2,
          backgroundColor: color,
          borderRadius: 1,
        }}
      />
    </View>
  );
}

export type ChevronDirection = 'up' | 'down' | 'left' | 'right';

const CHEVRON_ROTATION: Record<ChevronDirection, string> = {
  up: '-135deg',
  down: '45deg',
  left: '135deg',
  right: '-45deg',
};

export function ChevronGlyph({
  direction = 'down',
  color = colors.textMuted,
  size = 8,
}: GlyphProps & { direction?: ChevronDirection }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRightWidth: 1.8,
        borderBottomWidth: 1.8,
        borderColor: color,
        transform: [{ rotate: CHEVRON_ROTATION[direction] }],
      }}
    />
  );
}

/** Filled dot — the "live" pulse and the calendar's today marker. */
export function Dot({ color = colors.accent, size = 6 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
  );
}

/** Teardrop map pin, drawn as a rotated square with three rounded corners. */
export function PinGlyph({ color = colors.primary[600], size = 16 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.78,
          height: size * 0.78,
          borderWidth: 1.8,
          borderColor: color,
          borderTopLeftRadius: size * 0.4,
          borderTopRightRadius: size * 0.4,
          borderBottomLeftRadius: size * 0.4,
          borderBottomRightRadius: 0,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
}

/** Two opposed arrows — swaps pickup and destination. */
export function SwapGlyph({ color = colors.textStrong, size = 16 }: GlyphProps) {
  const stem = { width: 1.6, height: size * 0.46, backgroundColor: color, borderRadius: 1 } as const;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.22 }}>
      <View style={{ alignItems: 'center' }}>
        <ChevronGlyph direction="up" color={color} size={size * 0.3} />
        <View style={stem} />
      </View>
      <View style={{ alignItems: 'center' }}>
        <View style={stem} />
        <ChevronGlyph direction="down" color={color} size={size * 0.3} />
      </View>
    </View>
  );
}

/** Globe — the country select. A ring with one meridian and one parallel. */
export function GlobeGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.6,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size * 0.44,
          height: size - 3.2,
          borderRadius: size * 0.22,
          borderWidth: 1.4,
          borderColor: color,
        }}
      />
      <View style={{ width: size - 3.2, height: 1.4, backgroundColor: color }} />
    </View>
  );
}

/** Static tick — marks the chosen row in a select sheet. */
export function TickGlyph({ color = colors.primary[600], size = 12 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.5,
          height: size * 0.85,
          borderRightWidth: 2,
          borderBottomWidth: 2,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateY: -size * 0.08 }],
        }}
      />
    </View>
  );
}

/** Payment card: a rounded rectangle with a magnetic stripe. */
export function CardGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size, justifyContent: 'center' }}>
      <View
        style={{
          height: size * 0.72,
          borderWidth: 1.6,
          borderColor: color,
          borderRadius: 3,
          justifyContent: 'flex-start',
          overflow: 'hidden',
        }}
      >
        <View style={{ height: size * 0.18, marginTop: size * 0.1, backgroundColor: color }} />
      </View>
    </View>
  );
}

/** A car seen from the side: body, cabin and two wheels. */
export function CarGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const wheel = size * 0.26;
  return (
    <View style={{ width: size, height: size, justifyContent: 'center' }}>
      <View
        style={{
          marginLeft: size * 0.2,
          width: size * 0.56,
          height: size * 0.24,
          borderWidth: 1.6,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
        }}
      />
      <View style={{ height: size * 0.3, borderWidth: 1.6, borderColor: color, borderRadius: 3 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: size * 0.12, marginTop: -wheel / 2 }}>
        <View style={{ width: wheel, height: wheel, borderRadius: wheel / 2, backgroundColor: color }} />
        <View style={{ width: wheel, height: wheel, borderRadius: wheel / 2, backgroundColor: color }} />
      </View>
    </View>
  );
}

/** Magnifier — the search action and the empty-results state. */
export function SearchGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const ring = size * 0.66;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: ring,
          height: ring,
          borderRadius: ring / 2,
          borderWidth: 1.8,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: size * 0.08,
          bottom: size * 0.08,
          width: 1.8,
          height: size * 0.34,
          borderRadius: 1,
          backgroundColor: color,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
}

/** Office block — marks anything billed to the company rather than a person. */
export function BuildingGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const pane = { width: size * 0.15, height: size * 0.15, borderRadius: 1, backgroundColor: color } as const;
  const row = { flexDirection: 'row', justifyContent: 'space-between' } as const;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.76,
          height: size * 0.84,
          borderWidth: 1.6,
          borderColor: color,
          borderRadius: 2,
          paddingHorizontal: size * 0.12,
          paddingTop: size * 0.12,
          gap: size * 0.11,
        }}
      >
        <View style={row}>
          <View style={pane} />
          <View style={pane} />
        </View>
        <View style={row}>
          <View style={pane} />
          <View style={pane} />
        </View>
      </View>
    </View>
  );
}

/** Shield outline — marks the human-verification control. */
export function ShieldGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  return (
    <View
      style={{
        width: size * 0.82,
        height: size,
        borderWidth: 1.8,
        borderColor: color,
        borderTopLeftRadius: size * 0.16,
        borderTopRightRadius: size * 0.16,
        borderBottomLeftRadius: size * 0.44,
        borderBottomRightRadius: size * 0.44,
      }}
    />
  );
}

/** An outlined eye: show the password; `off` crosses it out (hide). */
export function EyeGlyph({ color = colors.textMuted, size = 18, off = false }: GlyphProps & { off?: boolean }) {
  return (
    <StrokeIcon
      size={size}
      color={color}
      paths={
        off
          ? [
              'M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.2 4.2',
              'M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6',
              'M9.9 9.9a3 3 0 0 0 4.2 4.2',
              'M3 3l18 18',
            ]
          : ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z']
      }
    />
  );
}

/** Tick from two positioned bars — the password rules checklist. */
export function CheckGlyph({ color = colors.success, size = 14 }: GlyphProps) {
  const stroke = 1.8;
  const bar = { position: 'absolute', height: stroke, backgroundColor: color, borderRadius: 1 } as const;

  return (
    <View style={{ width: size, height: size }}>
      {/* Short down-stroke, then the long up-stroke — a tick from two bars. */}
      <View
        style={[bar, { width: size * 0.37, left: size * 0.1, top: size * 0.675 - stroke / 2, transform: [{ rotate: '42deg' }] }]}
      />
      <View
        style={[bar, { width: size * 0.7, left: size * 0.285, top: size * 0.525 - stroke / 2, transform: [{ rotate: '-52deg' }] }]}
      />
    </View>
  );
}

/** Handset outline — marks a phone, mobile, work or fax contact. */
export function PhoneGlyph({ color = colors.primary[600], size = 16 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.62,
          height: size,
          borderWidth: 1.6,
          borderColor: color,
          borderRadius: size * 0.18,
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingBottom: size * 0.08,
        }}
      >
        <View
          style={{
            width: size * 0.2,
            height: 1.6,
            borderRadius: 1,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

/** An envelope with its flap. */
export function MailGlyph({ color = colors.primary[600], size = 16 }: GlyphProps) {
  return (
    <StrokeIcon
      size={size}
      color={color}
      paths={[
        'M4 5h16a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 4 5Z',
        'M3 6.5l9 6.5 9-6.5',
      ]}
    />
  );
}

/** Waste bin — the destructive action on a saved address. */
export function TrashGlyph({ color = colors.danger, size = 16 }: GlyphProps) {
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: size * 0.3,
          right: size * 0.3,
          height: size * 0.2,
          borderWidth: 1.6,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: 2,
          borderTopRightRadius: 2,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.2,
          left: 0,
          right: 0,
          height: 1.6,
          backgroundColor: color,
          borderRadius: 1,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: size * 0.3,
          left: size * 0.16,
          right: size * 0.16,
          bottom: 0,
          borderWidth: 1.6,
          borderTopWidth: 0,
          borderColor: color,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
        }}
      />
    </View>
  );
}

/** Left-pointing chevron: two rounded strokes meeting at the tip. */
export function ChevronLeftGlyph({ color = colors.primary[600], size = 18 }: GlyphProps) {
  const stroke = Math.max(2, size / 8);
  const arm = size * 0.48;
  const bar = {
    position: 'absolute',
    width: arm,
    height: stroke,
    borderRadius: stroke / 2,
    backgroundColor: color,
    left: size * 0.3,
  } as const;

  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[bar, { top: size / 2 - stroke / 2 - arm * 0.33, transform: [{ rotate: '-45deg' }] }]}
      />
      <View
        style={[bar, { top: size / 2 - stroke / 2 + arm * 0.33, transform: [{ rotate: '45deg' }] }]}
      />
    </View>
  );
}

/** A stroked line icon in a 24 × 24 box, drawn at `size`. Decorative. */
function StrokeIcon({ paths, color, size }: { paths: readonly string[]; color: string; size: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {paths.map((d) => (
          <Path key={d} d={d} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}
