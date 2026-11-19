import { RefreshControl, ScrollView, type ScrollViewProps } from 'react-native';

import { useScreenPull } from '@/context/ScreenRefreshContext';
import { colors } from '@/theme';

export type ScreenScrollViewProps = Omit<ScrollViewProps, 'refreshControl'> & {
  ref?: React.Ref<ScrollView>;
  /** Pull down to reload the screen. Off for screens with nothing to load (the sign-in forms). */
  refreshable?: boolean;
};

/**
 * A screen's page scroller: pulling it down reloads everything the screen
 * shows (`ScreenRefreshContext`, mounted per screen by the signed-in layout).
 * Outside such a screen there is nothing to reload, so there is no pull.
 *
 * The web build (`ScreenScrollView.web.tsx`) draws its own pull gesture:
 * react-native-web has no `RefreshControl`.
 */
export function ScreenScrollView({ refreshable = true, children, ref, ...scrollProps }: ScreenScrollViewProps) {
  const { available, pulling, pull } = useScreenPull();

  return (
    <ScrollView
      ref={ref}
      {...scrollProps}
      refreshControl={
        refreshable && available ? (
          <RefreshControl
            refreshing={pulling}
            onRefresh={pull}
            tintColor={colors.primary[600]}
            colors={[colors.primary[600]]}
            progressBackgroundColor={colors.surface}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}
