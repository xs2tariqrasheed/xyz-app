import * as WebBrowser from 'expo-web-browser';

import { hasRateRideUrl, rateRidePageUrl, rateRideUrl } from '@/config/rateRide';
import { hasWebsiteUrl, websiteUrl, type WebsitePage } from '@/config/website';
import { WEBSITE_MESSAGES } from '@/constants/messages';
import { colors } from '@/theme';

/**
 * A marketing-site page the app links to (`useOpenWebsite`). Rate a Ride has
 * its own URL (`EXPO_PUBLIC_RATE_A_RIDE_URL`), optionally for one ride.
 */
export type WebsiteTarget = { page: WebsitePage } | { page: 'rateRide'; rideNo?: string };

export type WebsiteTargetKey = WebsiteTarget['page'];

/** Each page's name: the link text in the menus. */
const WEBSITE_PAGE_LABELS: Readonly<Record<WebsiteTargetKey, string>> = {
  home: WEBSITE_MESSAGES.WEBSITE_HOME,
  companyInfo: WEBSITE_MESSAGES.COMPANY_INFO,
  ourServices: WEBSITE_MESSAGES.OUR_SERVICES,
  ourPolicies: WEBSITE_MESSAGES.OUR_POLICIES,
  sampleRates: WEBSITE_MESSAGES.SAMPLE_RATES,
  servicesRates: WEBSITE_MESSAGES.SERVICES_RATES,
  rateBook: WEBSITE_MESSAGES.RATE_BOOK,
  downloadReceipt: WEBSITE_MESSAGES.DOWNLOAD_RECEIPT,
  downloadInvoice: WEBSITE_MESSAGES.DOWNLOAD_INVOICE,
  customerService: WEBSITE_MESSAGES.CUSTOMER_SERVICE,
  openAccount: WEBSITE_MESSAGES.OPEN_ACCOUNT,
  complaint: WEBSITE_MESSAGES.COMPLAINT,
  faqs: WEBSITE_MESSAGES.FAQS,
  driversJoin: WEBSITE_MESSAGES.DRIVERS_JOIN,
  terms: WEBSITE_MESSAGES.TERMS,
  privacy: WEBSITE_MESSAGES.PRIVACY,
  rateRide: WEBSITE_MESSAGES.RATE_A_RIDE,
};

export function websiteTargetLabel(target: WebsiteTarget): string {
  return WEBSITE_PAGE_LABELS[target.page];
}

/** False while the target's URL is not configured — its links are then hidden. */
export function isWebsiteTargetAvailable(target: WebsiteTarget): boolean {
  return target.page === 'rateRide' ? hasRateRideUrl : hasWebsiteUrl;
}

/** The target's absolute URL. Only call it when `isWebsiteTargetAvailable`. */
export function websiteTargetUrl(target: WebsiteTarget): string {
  if (target.page === 'rateRide') return target.rideNo ? rateRideUrl(target.rideNo) : rateRidePageUrl();
  return websiteUrl(target.page);
}

/**
 * Opens a page outside the app: an in-app browser on iOS / Android, a new tab
 * on web. Call it straight from the press handler — mobile browsers block
 * `window.open` that comes too long after the tap.
 *
 * Marketing-site links go through `useOpenWebsite`, which keeps to the same tab
 * on web when nothing would be lost.
 *
 * Resolves to `failureMessage` when the page could not be opened, else null.
 */
export async function openExternalUrl(url: string, failureMessage: string): Promise<string | null> {
  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: colors.headerBg,
      controlsColor: colors.headerFg,
    });
    return null;
  } catch {
    return failureMessage;
  }
}
