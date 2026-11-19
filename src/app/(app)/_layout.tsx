import { Stack } from 'expo-router';

import { ScreenRefreshProvider } from '@/context/ScreenRefreshContext';
import { colors } from '@/theme';

/**
 * Signed-in screens. Access is guarded by the root layout.
 *
 * Each screen gets its own refresh (pull down, or coming back to it), mounted
 * above the screen so every read it makes takes part.
 */
export default function AppLayout() {
  return (
    <Stack
      screenLayout={({ children }) => <ScreenRefreshProvider>{children}</ScreenRefreshProvider>}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* The design-token showcase is a development tool: release builds
          send `/theme` back to the first available screen. */}
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="theme" />
      </Stack.Protected>
    </Stack>
  );
}
