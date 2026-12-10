import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { WebView, type WebViewNavigation, type WebViewProps } from 'react-native-webview';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { SYSTEM_MESSAGES, WEBSITE_MESSAGES } from '@/constants/messages';
import { isWebsiteHost, openExternalUrl } from '@/services/website';
import { colors, space } from '@/theme';

type ShouldStartLoadRequest = Parameters<NonNullable<WebViewProps['onShouldStartLoadWithRequest']>>[0];

export type WebsiteFrameProps = {
  url: string;
  /** The page's name, for screen readers. */
  title: string;
};

/**
 * iOS and Android: the page in a webview that fills the screen under the app
 * header. Pages of the marketing site stay in it; anything else (`tel:`,
 * `mailto:`, other sites) leaves for the system app or the in-app browser.
 * Android's back key steps back through the pages first. The browser build
 * uses an iframe (`WebsiteFrame.web.tsx`).
 */
export function WebsiteFrame({ url, title }: WebsiteFrameProps) {
  const webView = useRef<WebView>(null);
  const canGoBack = useRef(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current) return false;
      webView.current?.goBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const onShouldStartLoad = (request: ShouldStartLoadRequest) => {
    // Frames inside the page (maps, videos) load as the page asks.
    if (request.isTopFrame === false) return true;
    if (request.url.startsWith('about:') || isWebsiteHost(request.url)) return true;
    if (/^https?:/i.test(request.url)) void openExternalUrl(request.url, WEBSITE_MESSAGES.OPEN_FAILED);
    else void Linking.openURL(request.url).catch(() => undefined);
    return false;
  };

  const onNavigationStateChange = (state: WebViewNavigation) => {
    canGoBack.current = state.canGoBack;
  };

  const retry = () => {
    setFailed(false);
    setLoading(true);
    webView.current?.reload();
  };

  return (
    <View style={styles.root}>
      <WebView
        ref={webView}
        source={{ uri: url }}
        accessibilityLabel={title}
        style={styles.webView}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => setFailed(true)}
        onNavigationStateChange={onNavigationStateChange}
        onShouldStartLoadWithRequest={onShouldStartLoad}
        // Links that ask for a new window open in this one.
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures
      />

      {failed ? (
        <View style={styles.cover}>
          <Alert tone="danger" message={WEBSITE_MESSAGES.OPEN_FAILED} />
          <Button label={SYSTEM_MESSAGES.TRY_AGAIN} variant="outline" onPress={retry} />
        </View>
      ) : loading ? (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.primary[600]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  webView: { flex: 1, backgroundColor: colors.surface },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    gap: space.md,
    padding: space.lg,
  },
});
