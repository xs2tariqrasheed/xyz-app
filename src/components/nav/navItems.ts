import type { Href } from 'expo-router';

import { NAV_MESSAGES } from '@/constants/messages';
import { isWebsiteTargetAvailable, type WebsiteTarget } from '@/services/website';

import { ABOUT_LINKS, CONTACT_LINKS, RATES_LINKS } from './menuLinks';
import type { NavIconName } from './NavIcon';

type NavItemBase = {
  /** Unique per item. */
  key: string;
  label: string;
  /** The icon in front of the label in the menu drawer (the inline nav shows text only). */
  icon: NavIconName;
};

/** A screen of the app. */
export type NavLinkItem = NavItemBase & {
  kind: 'link';
  href: Href;
  /** Pathname that marks this item as the current page. */
  match: string;
};

/** A dropdown of marketing-site pages, each opened in the website screen. */
export type NavMenuItem = NavItemBase & {
  kind: 'menu';
  links: readonly WebsiteTarget[];
};

export type NavItem = NavLinkItem | NavMenuItem;

/** Where the customer is: the pathname, and the page the website screen shows. */
export type NavLocation = { pathname: string; websitePage?: string };

/** Primary navigation, in header and drawer order. */
const ALL_NAV_ITEMS: readonly NavItem[] = [
  { kind: 'link', key: 'home', label: NAV_MESSAGES.HOME, href: '/', match: '/', icon: 'home' },
  { kind: 'menu', key: 'about', label: NAV_MESSAGES.ABOUT, links: ABOUT_LINKS, icon: 'about' },
  { kind: 'menu', key: 'rates', label: NAV_MESSAGES.RATES, links: RATES_LINKS, icon: 'rates' },
  { kind: 'menu', key: 'contact', label: NAV_MESSAGES.CONTACT_US, links: CONTACT_LINKS, icon: 'contactUs' },
  { kind: 'link', key: 'rides', label: NAV_MESSAGES.RIDES, href: '/rides', match: '/rides', icon: 'rides' },
  { kind: 'link', key: 'receipts', label: NAV_MESSAGES.RECEIPTS, href: '/receipts', match: '/receipts', icon: 'receipts' },
  { kind: 'link', key: 'profile', label: NAV_MESSAGES.PROFILE, href: '/profile', match: '/profile', icon: 'profile' },
  { kind: 'link', key: 'addresses', label: NAV_MESSAGES.ADDRESSES, href: '/addresses', match: '/addresses', icon: 'addresses' },
  { kind: 'link', key: 'contacts', label: NAV_MESSAGES.CONTACTS, href: '/contacts', match: '/contacts', icon: 'contacts' },
  { kind: 'link', key: 'preferences', label: NAV_MESSAGES.PREFERENCES, href: '/preferences', match: '/preferences', icon: 'preferences' },
  { kind: 'link', key: 'reservation', label: NAV_MESSAGES.RESERVATION, href: '/reservation', match: '/reservation', icon: 'reservation' },
];

/**
 * The items to show: a menu keeps only the pages whose URL is configured, and
 * is left out when none is.
 */
export const NAV_ITEMS: readonly NavItem[] = ALL_NAV_ITEMS.flatMap<NavItem>((item) => {
  if (item.kind === 'link') return [item];
  const links = item.links.filter(isWebsiteTargetAvailable);
  return links.length > 0 ? [{ ...item, links }] : [];
});

/** Whether a menu holds the page the website screen is showing. */
export function menuHoldsPage(item: NavMenuItem, location: NavLocation): boolean {
  return location.pathname === '/website' && item.links.some((link) => link.page === location.websitePage);
}

export function isNavItemActive(item: NavItem, location: NavLocation): boolean {
  return item.kind === 'link' ? location.pathname === item.match : menuHoldsPage(item, location);
}
