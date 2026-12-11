import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeading } from '@/components/layout/PageHeading';
import { AppHeader } from '@/components/nav/AppHeader';
import { StatusScreen } from '@/components/system/StatusScreen';
import { WebsiteFrame } from '@/components/website/WebsiteFrame';
import { LOGIN_MESSAGES, NAV_MESSAGES, SYSTEM_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { useBackTarget } from '@/hooks/useBackTarget';
import {
  isWebsiteTargetAvailable,
  parseWebsiteTarget,
  websiteTargetLabel,
  websiteTargetUrl,
} from '@/services/website';
import { colors, contentMaxWidth, space } from '@/theme';

/**
 * A marketing-site page shown inside the app (`?page=terms`, `?page=rateRide&rideno=…`):
 * the app header, the way back, then the page itself — an iframe on web, a
 * webview on iOS and Android. Open it with `useOpenWebsite`.
 *
 * Outside the session guards, so the signed-out footer links reach it too.
 */
export default function WebsiteScreen() {
  const { page, rideno } = useLocalSearchParams<{ page?: string; rideno?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { status } = useAuth();
  const signedIn = status === 'signedIn';
  const backTarget = useBackTarget();

  const target = parseWebsiteTarget(page, rideno);

  if (!target || !isWebsiteTargetAvailable(target)) {
    return (
      <StatusScreen
        title={SYSTEM_MESSAGES.NOT_FOUND_TITLE}
        message={SYSTEM_MESSAGES.NOT_FOUND_MESSAGE}
        actions={[{ label: SYSTEM_MESSAGES.GO_HOME, onPress: () => router.replace(signedIn ? '/' : '/login') }]}
      />
    );
  }

  const title = websiteTargetLabel(target);
  // Opened straight onto (a link, or a reload on web): back to the first screen this visitor can use.
  const back = backTarget ?? {
    label: signedIn ? NAV_MESSAGES.HOME : LOGIN_MESSAGES.SCREEN_TITLE,
    onPress: () => router.replace(signedIn ? '/' : '/login'),
  };

  return (
    <View style={styles.root}>
      {signedIn ? <AppHeader /> : <View style={{ height: insets.top }} />}

      <View style={styles.heading}>
        <View style={styles.headingInner}>
          <PageHeading title={title} back={back} />
        </View>
      </View>

      {/* Keyed by URL, so another page starts with a fresh frame and loading state. */}
      <WebsiteFrame key={websiteTargetUrl(target)} url={websiteTargetUrl(target)} title={title} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  heading: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.md },
  headingInner: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
});
