import { usePathname } from 'expo-router';
import { Platform } from 'react-native';

import { WEBSITE_MESSAGES } from '@/constants/messages';
import { useReservation } from '@/context/ReservationContext';
import { openExternalUrl, websiteTargetUrl, type WebsiteTarget } from '@/services/website';

/**
 * Opens a marketing-site page at its own address: the same tab on web, the
 * in-app browser on iOS and Android.
 *
 * Leaving the tab unloads the app, so on web a registration or a reservation
 * in progress stays where it is and the page opens in a new tab instead.
 *
 * Resolves to an error message when the page could not be opened, else null.
 * On iOS that is once the customer closes the browser.
 */
export function useOpenWebsite(): (target: WebsiteTarget) => Promise<string | null> {
  const pathname = usePathname();
  const { hasUnsavedDraft } = useReservation();
  const keepTab = pathname === '/register' || hasUnsavedDraft;

  return (target) => {
    const url = websiteTargetUrl(target);
    if (Platform.OS === 'web' && !keepTab) {
      window.location.assign(url);
      return Promise.resolve(null);
    }
    return openExternalUrl(url, WEBSITE_MESSAGES.OPEN_FAILED);
  };
}
