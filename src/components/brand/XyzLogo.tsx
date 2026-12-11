import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { NAV_MESSAGES } from '@/constants/messages';
import { brand, colors } from '@/theme';

/** The master artwork's box (`assets/images/logo.svg`). */
const VIEW_BOX = '212 0 600 612';
const ASPECT = 600 / 612;

/**
 * The artwork's condensed face. iOS ships DIN Condensed itself; Android draws
 * its condensed system sans.
 */
const STRAPLINE_FONT = Platform.select({
  web: "'DIN Condensed', 'Arial Narrow', Arial, sans-serif",
  ios: 'DIN Condensed',
  android: 'sans-serif-condensed',
  default: undefined,
});

/**
 * The strapline's lettering is tiny once the logo shrinks to header size, so
 * below this height it is drawn taller (STRAPLINE_BOOST) while keeping the
 * artwork's line widths, which keeps it inside the black band.
 */
const STRAPLINE_BOOST_BELOW = 96;
const STRAPLINE_BOOST = 1.4;
const STRAPLINE_SIZE = 50;
const STRAPLINE_SPACING = 3;
/** The artwork's widths of "TWO WAY" and "RADIO", in viewBox units. */
const STRAPLINE_LEFT_WIDTH = 162;
const STRAPLINE_RIGHT_WIDTH = 109;

/**
 * Web squeezes each line to the artwork's width with textLength. Native
 * react-native-svg ignores textLength here (and centres by the unsqueezed
 * width), so there the boosted letters are narrowed back with a scale instead.
 */
const SQUEEZE_WITH_TEXT_LENGTH = Platform.OS === 'web';

type StraplineLineProps = {
  text: string;
  /** The line's centre and slope on the band, in viewBox units. */
  x: number;
  y: number;
  angle: number;
  width: number;
  scale: number;
};

function StraplineLine({ text, x, y, angle, width, scale }: StraplineLineProps) {
  const squeeze = SQUEEZE_WITH_TEXT_LENGTH ? '' : ` scale(${1 / scale} 1)`;
  return (
    <SvgText
      transform={`translate(${x} ${y}) rotate(${angle})${squeeze}`}
      fontFamily={STRAPLINE_FONT}
      fontWeight="700"
      fontSize={STRAPLINE_SIZE * scale}
      letterSpacing={STRAPLINE_SPACING * scale}
      textAnchor="middle"
      {...(SQUEEZE_WITH_TEXT_LENGTH && {
        textLength: width,
        lengthAdjust: 'spacingAndGlyphs' as const,
      })}
    >
      {text}
    </SvgText>
  );
}

export type XyzLogoTone = 'onLight' | 'onDark';

export type XyzLogoProps = {
  /** Height of the hexagon, in points. The width follows the artwork's ratio. */
  size?: number;
  /** `onLight` for white surfaces, `onDark` for the navy header and drawer. */
  tone?: XyzLogoTone;
  style?: StyleProp<ViewStyle>;
};

const INKS: Record<XyzLogoTone, { mark: string; paper: string }> = {
  onLight: { mark: brand.logoMark, paper: brand.logoPaper },
  onDark: { mark: colors.headerFg, paper: colors.headerBg },
};

/**
 * The hex XYZ Two Way Radio logo.
 *
 * Vector, ported from `assets/images/logo.svg`, so it stays crisp at every
 * density on web, iOS and Android and can be recoloured for a dark ground.
 */
export function XyzLogo({ size = 44, tone = 'onLight', style }: XyzLogoProps) {
  const { mark, paper } = INKS[tone];
  const scale = size < STRAPLINE_BOOST_BELOW ? STRAPLINE_BOOST : 1;
  // Moves the baseline down as the letters grow, so they stay centred in the band.
  const drop = 0.36 * STRAPLINE_SIZE * (scale - 1);

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={NAV_MESSAGES.BRAND_NAME}
      style={[{ width: size * ASPECT, height: size }, style]}
    >
      <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
        <Polygon fill={mark} points="512,0 812,92 812,520 512,612 212,520 212,92" />
        <Polygon fill={paper} points="512,48 766,126 766,429.5 512,507.4 258,429.5 258,126" />
        <G fill={mark} transform="translate(292 150)">
          <Polygon points="0,0 47,0 64,55.6 81,0 128,0 87.5,132.5 128,265 81,265 64,209.4 47,265 0,265 40.5,132.5" />
          <Polygon
            transform="translate(156 0)"
            points="0,0 47,0 64,64.5 81,0 128,0 86,148 86,265 42,265 42,148"
          />
          <Polygon
            transform="translate(312 0)"
            points="0,0 128,0 128,42 48,223 128,223 128,265 0,265 0,223 80,42 0,42"
          />
        </G>
        {/* The strapline is part of the mark, so it is drawn at every size. */}
        <G fill={paper}>
          <StraplineLine
            text={NAV_MESSAGES.LOGO_STRAP_LEFT}
            x={402}
            y={541 + drop}
            angle={17.05}
            width={STRAPLINE_LEFT_WIDTH}
            scale={scale}
          />
          <StraplineLine
            text={NAV_MESSAGES.LOGO_STRAP_RIGHT}
            x={610}
            y={547 + drop}
            angle={-17.05}
            width={STRAPLINE_RIGHT_WIDTH}
            scale={scale}
          />
          <Rect x={503} y={553} width={18} height={7} />
        </G>
      </Svg>
    </View>
  );
}
