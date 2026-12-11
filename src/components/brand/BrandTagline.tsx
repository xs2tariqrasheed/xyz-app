import { Platform, Text, type StyleProp, type TextStyle } from 'react-native';

import { NAV_MESSAGES } from '@/constants/messages';
import { brand, colors } from '@/theme';

import type { XyzLogoTone } from './XyzLogo';

/**
 * A script face for the tagline, from the fonts each platform already ships:
 * Snell Roundhand on Apple devices, Android's built-in `cursive`, and the
 * nearest script a desktop browser has.
 */
const TAGLINE_FONT = Platform.select({
  ios: 'Snell Roundhand',
  android: 'cursive',
  default: "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive",
});

export type BrandTaglineProps = {
  /** Font size in points; the line height follows. */
  size?: number;
  /** Matches the logo beside it: dark on white, white on navy. */
  tone?: XyzLogoTone;
  style?: StyleProp<TextStyle>;
};

/** "Luxury Executive Sedan Service" in script: the line that goes with the hex logo. */
export function BrandTagline({ size = 22, tone = 'onLight', style }: BrandTaglineProps) {
  return (
    <Text
      numberOfLines={1}
      style={[
        {
          color: tone === 'onDark' ? colors.headerFg : brand.logoMark,
          fontFamily: TAGLINE_FONT,
          fontSize: size,
          lineHeight: Math.round(size * 1.35),
        },
        style,
      ]}
    >
      {NAV_MESSAGES.TAGLINE}
    </Text>
  );
}
