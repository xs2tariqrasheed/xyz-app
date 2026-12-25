import { useRouter } from 'expo-router';
import { useNavigationState, useRoute } from 'expo-router/react-navigation';

import { SCREEN_LABELS, screenLabel } from '@/components/nav/screenLabels';

type NavigationRoute = {
  name: string;
  state?: { index?: number; routes: NavigationRoute[] };
};

export type BackTarget = {
  /** The previous screen's name — the only text the back button shows. */
  label: string;
  onPress: () => void;
};

/**
 * Where the header back button goes from this screen, or `null` on a starting
 * screen (Home, Log in).
 *
 * The screen behind this one in its stack when there is one; otherwise (a
 * link opened straight onto this screen, or a reload on web) its parent from
 * `SCREEN_LABELS`, which replaces this screen.
 */
export function useBackTarget(): BackTarget | null {
  const router = useRouter();
  const route = useRoute();
  const previous = useNavigationState((state) => {
    const position = state.routes.findIndex((entry) => entry.key === route.key);
    if (position <= 0) return undefined;
    // A group behind this screen (the signed-in app, behind the website page)
    // is named after the screen it shows.
    let behind: NavigationRoute = state.routes[position - 1];
    while (behind.state?.routes) {
      const nested = behind.state.routes[behind.state.index ?? behind.state.routes.length - 1];
      if (!nested) break;
      behind = nested;
    }
    return behind.name;
  });

  const own = SCREEN_LABELS[route.name];
  if (own?.root) return null;
  if (previous) return { label: screenLabel(previous), onPress: () => router.back() };

  const parent = own?.parent;
  if (!parent) return null;
  const parentName = typeof parent === 'string' ? parent.replace(/^\//, '') || 'index' : '';
  return { label: screenLabel(parentName), onPress: () => router.replace(parent) };
}
