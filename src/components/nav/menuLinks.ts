import type { WebsiteTarget } from '@/services/website';

/** The header's About menu: the booking site's About pages, then the legal pages. */
export const ABOUT_LINKS: readonly WebsiteTarget[] = [
  { page: 'companyInfo' },
  { page: 'ourServices' },
  { page: 'ourPolicies' },
  { page: 'home' },
  { page: 'terms' },
  { page: 'privacy' },
];

/** The header's Rates menu. */
export const RATES_LINKS: readonly WebsiteTarget[] = [
  { page: 'sampleRates' },
  { page: 'servicesRates' },
  { page: 'rateBook' },
];

/** The header's Contact Us menu. */
export const CONTACT_LINKS: readonly WebsiteTarget[] = [
  { page: 'customerService' },
  { page: 'openAccount' },
  { page: 'complaint' },
  { page: 'rateRide' },
  { page: 'faqs' },
  { page: 'driversJoin' },
];
