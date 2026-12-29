import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { NAV_MESSAGES } from '@/constants/messages';
import { colors } from '@/theme';

/** The artwork's box, cropped to the car and its shadow; it keeps its shape at any column width. */
const TOP = 168;
const WIDTH = 800;
const HEIGHT = 238;

const WHEEL_Y = 334;
const REAR_WHEEL_X = 206;
const FRONT_WHEEL_X = 626;
const TYRE_RADIUS = 48;
const RIM_RADIUS = 36;
const SPOKE_ANGLES = Array.from({ length: 10 }, (_, index) => index * 36);

/** The whole side of the car, nose to the right, with the wheel arches cut out. */
const BODY =
  'M56 338 C48 322 46 300 50 278 C52 262 58 250 70 246 C100 238 132 235 162 232 ' +
  'C200 206 250 184 312 178 C362 173 420 175 462 187 C500 198 540 219 574 240 ' +
  'C634 241 694 249 729 266 C748 277 754 296 755 316 C755 332 752 344 742 350 ' +
  'L676 353 A54 54 0 1 0 576 353 L256 353 A54 54 0 1 0 156 353 L76 350 C66 349 60 346 56 338 Z';

/** Side glass, front and rear doors with the quarter light. */
const GLASS = 'M196 236 C232 208 274 193 322 189 C368 186 414 187 450 197 C482 206 512 222 536 241 L196 237 Z';

export type SedanIllustrationProps = {
  style?: StyleProp<ViewStyle>;
};

/** Executive sedan in profile, drawn as vectors so it stays sharp at any size on web, iOS and Android. */
export function SedanIllustration({ style }: SedanIllustrationProps) {
  // Gradient ids are global to the page on web, so each copy needs its own.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (name: string) => `sedan-${uid}-${name}`;
  const fill = (name: string) => `url(#${id(name)})`;

  return (
    <View
      style={[styles.scene, style]}
      accessibilityRole="image"
      accessibilityLabel={NAV_MESSAGES.SEDAN_A11Y}
    >
      <Svg width="100%" height="100%" viewBox={`0 ${TOP} ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id={id('shadow')} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={colors.primary[900]} stopOpacity={0.5} />
            <Stop offset="0.65" stopColor={colors.primary[900]} stopOpacity={0.24} />
            <Stop offset="1" stopColor={colors.primary[900]} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id={id('paint')} gradientUnits="userSpaceOnUse" x1="0" y1="175" x2="0" y2="353">
            <Stop offset="0" stopColor={colors.primary[500]} />
            <Stop offset="0.14" stopColor={colors.primary[700]} />
            <Stop offset="0.36" stopColor={colors.primary[600]} />
            <Stop offset="0.5" stopColor={colors.primary[600]} />
            <Stop offset="0.56" stopColor={colors.primary[800]} />
            <Stop offset="0.78" stopColor={colors.primary[700]} />
            <Stop offset="1" stopColor={colors.primary[900]} />
          </LinearGradient>
          <LinearGradient id={id('sheen')} gradientUnits="userSpaceOnUse" x1="60" y1="0" x2="745" y2="0">
            <Stop offset="0" stopColor={colors.primary[200]} stopOpacity={0} />
            <Stop offset="0.3" stopColor={colors.primary[200]} stopOpacity={0.55} />
            <Stop offset="0.75" stopColor={colors.primary[100]} stopOpacity={0.8} />
            <Stop offset="1" stopColor={colors.primary[200]} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={id('glass')} gradientUnits="userSpaceOnUse" x1="0" y1="186" x2="0" y2="241">
            <Stop offset="0" stopColor={colors.primary[900]} />
            <Stop offset="1" stopColor={colors.primary[800]} />
          </LinearGradient>
          <LinearGradient id={id('reflection')} gradientUnits="userSpaceOnUse" x1="0" y1="186" x2="0" y2="241">
            <Stop offset="0" stopColor={colors.primary[200]} stopOpacity={0.5} />
            <Stop offset="1" stopColor={colors.primary[200]} stopOpacity={0.06} />
          </LinearGradient>
          <LinearGradient id={id('alloy')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.surface} />
            <Stop offset="1" stopColor={colors.textDisabled} />
          </LinearGradient>
          <ClipPath id={id('glassClip')}>
            <Path d={GLASS} />
          </ClipPath>
        </Defs>

        <Ellipse cx={402} cy={382} rx={378} ry={20} fill={fill('shadow')} />

        {/* Underbody, seen through the wheel arches. */}
        <Path d="M150 274 H682 V352 H590 L580 360 H252 L242 352 H150 Z" fill={colors.primary[900]} />
        <Path d={BODY} fill={fill('paint')} />

        {/* Roof light, shoulder line, and the crease above the sill. */}
        <Path d="M176 229 C214 204 262 188 316 182 C364 178 418 180 458 191 C496 202 532 221 562 239" stroke={colors.primary[300]} strokeOpacity={0.5} strokeWidth={2} fill="none" />
        <Path d="M58 262 C190 250 400 252 560 257 C640 259 698 263 734 276" stroke={fill('sheen')} strokeWidth={3} fill="none" />
        <Path d="M270 326 C370 319 480 319 562 324" stroke={colors.primary[400]} strokeOpacity={0.55} strokeWidth={2} fill="none" />

        {/* Side glass with its reflection, pillars and bright trim. */}
        <Path d={GLASS} fill={fill('glass')} />
        <G clipPath={fill('glassClip')}>
          <Path d="M300 180 H352 L306 245 H246 Z" fill={fill('reflection')} />
          <Path d="M432 180 H474 L436 245 H384 Z" fill={fill('reflection')} />
          <Path d="M368 180 H379 L382 245 H369 Z" fill={colors.primary[900]} />
          <Path d="M250 180 H254 L252 245 H247 Z" fill={colors.primary[900]} />
        </G>
        <Path d={GLASS} fill="none" stroke={colors.borderStrong} strokeWidth={2.5} strokeLinejoin="round" />

        {/* Door shuts and handles. */}
        <G stroke={colors.primary[900]} strokeOpacity={0.75} strokeWidth={1.8} fill="none">
          <Path d="M375 241 C377 280 377 316 373 344" />
          <Path d="M536 243 C549 262 552 304 544 344 H278" />
          <Path d="M232 239 C236 262 250 274 262 296" />
        </G>
        <G fill={colors.borderStrong}>
          <Rect x={262} y={265} width={34} height={5} rx={2.5} />
          <Rect x={392} y={266} width={34} height={5} rx={2.5} />
        </G>

        {/* Door mirror. */}
        <Path d="M504 238 C503 228 510 223 522 224 C532 225 536 231 535 239 Z" fill={colors.primary[600]} stroke={colors.primary[900]} strokeWidth={1.2} />

        {/* Headlight and tail light. */}
        <Path d="M692 269 C714 270 733 277 746 292 C727 292 706 286 692 269 Z" fill={colors.primary[50]} stroke={colors.primary[300]} strokeWidth={1.5} />
        <Path d="M51 274 C66 268 88 268 106 271 C98 281 74 285 50 285 Z" fill={colors.danger} />
        <Path d="M54 275 C68 271 84 271 98 273" stroke={colors.dangerBorder} strokeWidth={2} fill="none" />

        {/* Lower air intake, rear reflector and sill trim. */}
        <Path d="M716 324 L753 320 L751 333 L722 334 Z" fill={colors.primary[900]} />
        <Rect x={54} y={322} width={30} height={5} rx={2.5} fill={colors.danger} />
        <Path d="M268 347 H564" stroke={colors.borderStrong} strokeWidth={2.5} strokeLinecap="round" />

        <Wheel x={REAR_WHEEL_X} alloy={fill('alloy')} />
        <Wheel x={FRONT_WHEEL_X} alloy={fill('alloy')} />
      </Svg>
    </View>
  );
}

function Wheel({ x, alloy }: { x: number; alloy: string }) {
  return (
    <G transform={`translate(${x} ${WHEEL_Y})`}>
      <Circle r={TYRE_RADIUS} fill={colors.textTitle} />
      <Circle r={RIM_RADIUS} fill={colors.textStrong} />
      {/* Brake disc behind the spokes. */}
      <Circle r={22} fill={colors.textMuted} />
      {SPOKE_ANGLES.map((angle) => (
        <Path key={angle} d={`M-2.4 -7 L-3.6 -${RIM_RADIUS - 1} H3.6 L2.4 -7 Z`} fill={colors.borderStrong} transform={`rotate(${angle})`} />
      ))}
      <Circle r={RIM_RADIUS} fill="none" stroke={alloy} strokeWidth={3.5} />
      <Circle r={8} fill={alloy} />
      <Circle r={3.5} fill={colors.primary[700]} />
    </G>
  );
}

const styles = StyleSheet.create({
  scene: {
    width: '100%',
    aspectRatio: WIDTH / HEIGHT,
  },
});
