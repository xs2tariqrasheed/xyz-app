import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { NAV_MESSAGES } from '@/constants/messages';
import { brand, colors } from '@/theme';

/** Below this height the "TWO WAY RADIO" strapline is illegible, so only its band is drawn. */
const STRAPLINE_MIN_SIZE = 56;

/** The master artwork's box (`assets/images/logo.svg`). */
const VIEW_BOX = '212 0 600 612';
const ASPECT = 600 / 612;

/** The artwork's condensed face on web; native draws the strapline in the system bold. */
const STRAPLINE_FONT = Platform.select({
  web: "'DIN Condensed', 'Arial Narrow', Arial, sans-serif",
  default: undefined,
});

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
  const showStrapline = size >= STRAPLINE_MIN_SIZE;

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
        {showStrapline ? (
          <G fill={paper}>
            <SvgText
              transform="translate(402 541) rotate(17.05)"
              fontFamily={STRAPLINE_FONT}
              fontWeight="700"
              fontSize={50}
              letterSpacing={3}
              textAnchor="middle"
            >
              {NAV_MESSAGES.LOGO_STRAP_LEFT}
            </SvgText>
            <SvgText
              transform="translate(610 547) rotate(-17.05)"
              fontFamily={STRAPLINE_FONT}
              fontWeight="700"
              fontSize={50}
              letterSpacing={3}
              textAnchor="middle"
            >
              {NAV_MESSAGES.LOGO_STRAP_RIGHT}
            </SvgText>
            <Rect x={503} y={553} width={18} height={7} />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}
