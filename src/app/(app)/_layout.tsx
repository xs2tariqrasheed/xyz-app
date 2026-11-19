import { Stack } from 'expo-router';

import { colors } from '@/theme';

/** Signed-in screens. Access is guarded by the root layout. */
export default function AppLayout() {
  return (
    <Stack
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
