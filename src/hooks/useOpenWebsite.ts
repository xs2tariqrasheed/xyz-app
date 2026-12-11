import { useRouter } from 'expo-router';
import { Platform } from 'react-native';

import { WEBSITE_MESSAGES } from '@/constants/messages';
import {
  openExternalUrl,
  websiteTargetParams,
  websiteTargetUrl,
  type WebsiteTarget,
} from '@/services/website';

/**
 * Opens a marketing-site page inside the app: the website screen, under the
 * app's header and with a way back, in the same tab on web.
 *
 * Android's webview cannot show a PDF, so the Ratebook opens in the in-app
 * browser there. Resolves to an error message when that fails, else null.
 */
export function useOpenWebsite(): (target: WebsiteTarget) => Promise<string | null> {
  const router = useRouter();

  return (target) => {
    if (Platform.OS === 'android' && target.page === 'rateBook') {
      return openExternalUrl(websiteTargetUrl(target), WEBSITE_MESSAGES.OPEN_FAILED);
    }
    router.push({ pathname: '/website', params: websiteTargetParams(target) });
    return Promise.resolve(null);
  };
}
