import * as WebBrowser from 'expo-web-browser';

import { hasRateRideUrl, rateRidePageUrl, rateRideUrl } from '@/config/rateRide';
import { hasWebsiteUrl, WEBSITE_PAGES, websiteUrl, type WebsitePage } from '@/config/website';
import { WEBSITE_MESSAGES } from '@/constants/messages';
import { colors } from '@/theme';

/**
 * A marketing-site page the app shows in its own website screen
 * (`src/app/website.tsx`). Rate a Ride has its own URL
 * (`EXPO_PUBLIC_RATE_A_RIDE_URL`), optionally for one ride.
 */
export type WebsiteTarget = { page: WebsitePage } | { page: 'rateRide'; rideNo?: string };

export type WebsiteTargetKey = WebsiteTarget['page'];

/** Each page's name: the link text in the menus and the website screen's title. */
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

function isWebsitePage(value: string): value is WebsitePage {
  return Object.hasOwn(WEBSITE_PAGES, value);
}

/**
 * The website screen's route params back to a target. Only known pages are
 * accepted, so the screen can never be pointed at an arbitrary URL.
 */
export function parseWebsiteTarget(page: string | undefined, rideNo: string | undefined): WebsiteTarget | null {
  if (!page) return null;
  if (page === 'rateRide') return rideNo ? { page, rideNo } : { page };
  return isWebsitePage(page) ? { page } : null;
}

/** The website screen's route params for a target. */
export function websiteTargetParams(target: WebsiteTarget): { page: string; rideno?: string } {
  return target.page === 'rateRide' && target.rideNo
    ? { page: target.page, rideno: target.rideNo }
    : { page: target.page };
}

/** Hosts whose pages stay inside the website screen; links elsewhere leave the app. */
export function isWebsiteHost(url: string): boolean {
  const host = hostOf(url);
  if (!host) return false;
  const own = [hasWebsiteUrl ? websiteUrl('home') : null, hasRateRideUrl ? rateRidePageUrl() : null];
  return own.some((ownUrl) => ownUrl !== null && hostOf(ownUrl) === host);
}

/** Hostname without a leading `www.`, so xyzcar.com and www.xyzcar.com match. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Opens a page outside the app: an in-app browser on iOS / Android, a new tab
 * on web. Call it straight from the press handler — mobile browsers block
 * `window.open` that comes too long after the tap.
 *
 * Marketing-site pages open in the app's own website screen instead
 * (`useOpenWebsite`); this is for other sites (Google's reCAPTCHA terms) and
 * pages a webview cannot show.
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
