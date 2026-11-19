import type { Href } from 'expo-router';

import {
  CHANGE_PASSWORD_MESSAGES,
  FORGOT_PASSWORD_MESSAGES,
  LOGIN_MESSAGES,
  NAV_MESSAGES,
  RECEIPTS_MESSAGES,
  REGISTER_MESSAGES,
  RESERVATION_INFO_MESSAGES,
  TRACKING_MESSAGES,
  VOUCHER_MESSAGES,
} from '@/constants/messages';

export type ScreenLabel = {
  /** The name the header back button shows when this screen is the one behind. */
  label: string;
  /** Where back goes when nothing is behind this screen (a link opened straight onto it). */
  parent?: Href;
  /** A starting screen: never offers a way back. */
  root?: true;
};

/**
 * Every route by its expo-router name (the file name under `src/app/` or
 * `src/app/(app)/`), for the header back button.
 */
export const SCREEN_LABELS: Readonly<Record<string, ScreenLabel>> = {
  // Signed in — src/app/(app)/
  index: { label: NAV_MESSAGES.HOME, root: true },
  about: { label: NAV_MESSAGES.ABOUT, parent: '/' },
  rates: { label: NAV_MESSAGES.RATES, parent: '/' },
  contact: { label: NAV_MESSAGES.CONTACT_US, parent: '/' },
  rides: { label: NAV_MESSAGES.RIDES, parent: '/' },
  receipts: { label: NAV_MESSAGES.RECEIPTS, parent: '/' },
  profile: { label: NAV_MESSAGES.PROFILE, parent: '/' },
  addresses: { label: NAV_MESSAGES.ADDRESSES, parent: '/' },
  contacts: { label: NAV_MESSAGES.CONTACTS, parent: '/' },
  preferences: { label: NAV_MESSAGES.PREFERENCES, parent: '/' },
  reservation: { label: NAV_MESSAGES.RESERVATION, parent: '/' },
  'reservation-info': { label: RESERVATION_INFO_MESSAGES.SCREEN_TITLE, parent: '/rides' },
  'track-ride': { label: TRACKING_MESSAGES.SCREEN_TITLE, parent: '/rides' },
  voucher: { label: VOUCHER_MESSAGES.SCREEN_TITLE, parent: '/rides' },
  receipt: { label: RECEIPTS_MESSAGES.RECEIPT_TITLE, parent: '/rides' },
  'change-password': { label: CHANGE_PASSWORD_MESSAGES.SCREEN_TITLE, parent: '/profile' },
  'mailing-address': { label: NAV_MESSAGES.MAILING_ADDRESS, parent: '/profile' },
  theme: { label: NAV_MESSAGES.THEME, parent: '/' },

  // Signed out — src/app/
  login: { label: LOGIN_MESSAGES.SCREEN_TITLE, root: true },
  register: { label: REGISTER_MESSAGES.SCREEN_TITLE, parent: '/login' },
  'forgot-password': { label: FORGOT_PASSWORD_MESSAGES.SCREEN_TITLE, parent: '/login' },
};

/** The back button's name for a route; a route missing from the table reads "Back". */
export function screenLabel(routeName: string): string {
  return SCREEN_LABELS[routeName]?.label ?? NAV_MESSAGES.BACK;
}
