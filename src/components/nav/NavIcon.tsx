import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export type NavIconName =
  | 'home'
  | 'about'
  | 'rates'
  | 'contactUs'
  | 'rides'
  | 'receipts'
  | 'profile'
  | 'addresses'
  | 'contacts'
  | 'preferences'
  | 'reservation'
  | 'logout'
  | 'lock';

/** Stroked line icons in a 24 × 24 box, one shared stroke weight. */
const NAV_ICON_PATHS: Readonly<Record<NavIconName, readonly string[]>> = {
  /** House: roof and walls with a door. */
  home: ['M3 10.5 12 3l9 7.5', 'M5 9v11h5v-6h4v6h5V9'],
  /** Info circle. */
  about: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 11v5', 'M12 7.5h.01'],
  /** Price tag with its hole. */
  rates: [
    'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z',
    'M7.5 7.5h.01',
  ],
  /** Speech bubble. */
  contactUs: ['M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z'],
  /** Car seen from the side. */
  rides: [
    'M5 17H4a1 1 0 0 1-1-1v-4l2.2-5.2A1.5 1.5 0 0 1 6.6 6h10.8a1.5 1.5 0 0 1 1.4.8L21 12v4a1 1 0 0 1-1 1h-1',
    'M9 17h6',
    'M3 12h18',
    'M7 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
    'M17 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  ],
  /** Receipt with a torn bottom edge. */
  receipts: ['M6 3h12v18l-3-2-3 2-3-2-3 2V3Z', 'M9 8h6', 'M9 12h6'],
  /** Person: head and shoulders. */
  profile: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', 'M4 21a8 8 0 0 1 16 0'],
  /** Map pin. */
  addresses: [
    'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z',
    'M12 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  ],
  /** Two people. */
  contacts: [
    'M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
    'M2.5 20a6.5 6.5 0 0 1 13 0',
    'M16 4.2a3.5 3.5 0 0 1 0 6.6',
    'M18 14a6.5 6.5 0 0 1 3.5 6',
  ],
  /** Three sliders. */
  preferences: ['M4 6h16', 'M4 12h16', 'M4 18h16', 'M9 4v4', 'M15 10v4', 'M7 16v4'],
  /** Calendar. */
  reservation: [
    'M4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6Z',
    'M4 10h16',
    'M8 3v4',
    'M16 3v4',
  ],
  /** Door with an arrow leaving it. */
  logout: ['M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5', 'M15 8l4 4-4 4', 'M19 12H9'],
  /** Padlock: shackle over a body with a keyhole. */
  lock: [
    'M6 11a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-9Z',
    'M8.5 10V7a3.5 3.5 0 0 1 7 0v3',
    'M12 14.5v2.5',
  ],
};

export type NavIconProps = {
  name: NavIconName;
  color: string;
  size?: number;
};

/**
 * A stroked line icon: the menu's icon for a screen, or a field's leading
 * icon. Decorative: the label beside it already names the item or field, so
 * screen readers skip it.
 */
export function NavIcon({ name, color, size = 20 }: NavIconProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {NAV_ICON_PATHS[name].map((d) => (
          <Path
            key={d}
            d={d}
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </Svg>
    </View>
  );
}
