import { useFocusEffect, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SectionBackNavigationOptions } from './useSectionBackNavigation';

type NavigationAction = Parameters<Parameters<typeof usePreventRemove>[1]>[0]['data']['action'];

/**
 * Makes the browser's Back return to the previous section of a multi-section
 * screen (the booking form) instead of leaving it.
 *
 * The sections are not routes, so the browser has no history entry for them.
 * While there is a section to return to, one extra entry — a guard, with the
 * same URL and the router's own history id — sits on top of the screen's
 * entry. Back pops the guard: the router finds the same id and page, so the
 * screen stays as it is, and this hook shows the previous section and puts a
 * new guard back. On the first section there is no guard, so Back leaves.
 *
 * Coming back to the screen from another page (Back from a page the menu
 * opened) lands on the guard, which is not a Back on the form. That is told
 * apart by the screen having lost focus since its guard went on: the router
 * switches screens before this hook hears the popstate, so focus itself cannot
 * be read at that moment.
 *
 * Leaving the screen in a way that removes it first takes the guard off, so
 * the router's own history stays in step with the browser's.
 */
export function useSectionBackNavigation({ canGoBack, onBack }: SectionBackNavigationOptions): void {
  const navigation = useNavigation();
  const [guarded, setGuarded] = useState(false);
  const guardedRef = useRef(false);
  // The URL the guard was pushed on: only a pop that lands there concerns the form.
  const guardPath = useRef('');
  // Another screen covered this one since the guard went on.
  const leftSinceGuard = useRef(false);
  // A `history.back()` this hook made itself, to take its guard off.
  const ownPop = useRef(false);
  // The navigation that was held while the guard came off.
  const heldAction = useRef<NavigationAction | null>(null);
  // Bumped after each Back, so the guard is put back even if the section did not change.
  const [backs, setBacks] = useState(0);

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });

  useFocusEffect(
    useCallback(
      () => () => {
        leftSinceGuard.current = true;
      },
      [],
    ),
  );

  useEffect(() => {
    const onPopState = () => {
      if (ownPop.current) {
        ownPop.current = false;
        const action = heldAction.current;
        heldAction.current = null;
        // Let the router settle on the popped entry before it moves on.
        if (action) setTimeout(() => navigation.dispatch(action), 0);
        return;
      }
      if (!guardedRef.current || window.location.pathname !== guardPath.current) return;
      if (leftSinceGuard.current) {
        // Back from another page, onto the guard: the form is shown as it was.
        leftSinceGuard.current = false;
        return;
      }
      // Back from the guard onto the screen's own entry: the previous section.
      guardedRef.current = false;
      setGuarded(false);
      onBackRef.current();
      setBacks((count) => count + 1);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigation]);

  useEffect(() => {
    if (canGoBack && !guardedRef.current) {
      // Same URL and router state (its history id), so the router treats both entries as this screen.
      window.history.pushState(window.history.state, '');
      guardPath.current = window.location.pathname;
      leftSinceGuard.current = false;
      guardedRef.current = true;
      setGuarded(true);
    } else if (!canGoBack && guardedRef.current) {
      ownPop.current = true;
      guardedRef.current = false;
      setGuarded(false);
      window.history.back();
    }
  }, [canGoBack, backs]);

  usePreventRemove(guarded, ({ data }) => {
    heldAction.current = data.action;
    ownPop.current = true;
    guardedRef.current = false;
    setGuarded(false);
    window.history.back();
  });
}
