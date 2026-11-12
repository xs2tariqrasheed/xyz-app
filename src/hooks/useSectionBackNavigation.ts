import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

export type SectionBackNavigationOptions = {
  /** True while there is an earlier section to return to. */
  canGoBack: boolean;
  /** Shows the previous section. */
  onBack: () => void;
};

/**
 * Makes the device's Back return to the previous section of a multi-section
 * screen (the booking form) instead of leaving it. On Android the hardware
 * Back button is taken while this screen is focused and there is a section to
 * return to; on the first section it leaves the screen as usual.
 *
 * The web build (`useSectionBackNavigation.web.ts`) does the same for the
 * browser's Back button.
 */
export function useSectionBackNavigation({ canGoBack, onBack }: SectionBackNavigationOptions): void {
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });

  useFocusEffect(
    useCallback(() => {
      if (!canGoBack) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        onBackRef.current();
        return true;
      });
      return () => subscription.remove();
    }, [canGoBack]),
  );
}
