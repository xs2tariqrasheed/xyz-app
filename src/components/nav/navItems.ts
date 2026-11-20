import type { Href } from 'expo-router';

import { NAV_MESSAGES } from '@/constants/messages';

import type { NavIconName } from './NavIcon';

export type NavItem = {
  label: string;
  href: Href;
  /** Pathname that marks this item as the current page. */
  match: string;
  /** The icon in front of the label in the menu drawer (the inline nav shows text only). */
  icon: NavIconName;
};

/** Primary navigation, in header and drawer order. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: NAV_MESSAGES.HOME, href: '/', match: '/', icon: 'home' },
  { label: NAV_MESSAGES.ABOUT, href: '/about', match: '/about', icon: 'about' },
  { label: NAV_MESSAGES.RATES, href: '/rates', match: '/rates', icon: 'rates' },
  { label: NAV_MESSAGES.CONTACT_US, href: '/contact', match: '/contact', icon: 'contactUs' },
  { label: NAV_MESSAGES.RIDES, href: '/rides', match: '/rides', icon: 'rides' },
  { label: NAV_MESSAGES.RECEIPTS, href: '/receipts', match: '/receipts', icon: 'receipts' },
  { label: NAV_MESSAGES.PROFILE, href: '/profile', match: '/profile', icon: 'profile' },
  { label: NAV_MESSAGES.ADDRESSES, href: '/addresses', match: '/addresses', icon: 'addresses' },
  { label: NAV_MESSAGES.CONTACTS, href: '/contacts', match: '/contacts', icon: 'contacts' },
  { label: NAV_MESSAGES.PREFERENCES, href: '/preferences', match: '/preferences', icon: 'preferences' },
  { label: NAV_MESSAGES.RESERVATION, href: '/reservation', match: '/reservation', icon: 'reservation' },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return pathname === item.match;
}
