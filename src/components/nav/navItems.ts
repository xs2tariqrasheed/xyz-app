import type { Href } from 'expo-router';

import { NAV_MESSAGES } from '@/constants/messages';

export type NavItem = {
  label: string;
  href: Href;
  /** Pathname that marks this item as the current page. */
  match: string;
};

/** Primary navigation, in header and drawer order. */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: NAV_MESSAGES.HOME, href: '/', match: '/' },
  { label: NAV_MESSAGES.ABOUT, href: '/about', match: '/about' },
  { label: NAV_MESSAGES.RATES, href: '/rates', match: '/rates' },
  { label: NAV_MESSAGES.CONTACT_US, href: '/contact', match: '/contact' },
  { label: NAV_MESSAGES.RIDES, href: '/rides', match: '/rides' },
  { label: NAV_MESSAGES.RECEIPTS, href: '/receipts', match: '/receipts' },
  { label: NAV_MESSAGES.PROFILE, href: '/profile', match: '/profile' },
  { label: NAV_MESSAGES.ADDRESSES, href: '/addresses', match: '/addresses' },
  { label: NAV_MESSAGES.CONTACTS, href: '/contacts', match: '/contacts' },
  { label: NAV_MESSAGES.PREFERENCES, href: '/preferences', match: '/preferences' },
  { label: NAV_MESSAGES.RESERVATION, href: '/reservation', match: '/reservation' },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return pathname === item.match;
}
