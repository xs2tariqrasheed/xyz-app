import { useFocusEffect } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/**
 * One screen's "load it all again": pulling the page down, or coming back to
 * it from another screen.
 *
 * The provider wraps every signed-in screen (the `screenLayout` of
 * `src/app/(app)/_layout.tsx`), so it sits above the screen's own component
 * and every read in it. Every `useFetchData` under it folds `refreshKey` into
 * its run, so a refresh re-reads everything the screen shows — step children
 * and cards included — with no wiring per screen. Shared contexts that live
 * above the screens (the profile, the saved addresses) take part through
 * `register`, which their hooks call for the screens that read them.
 *
 * Outside a provider (contexts mounted above the screens, the sign-in
 * screens) the key stays 0, nothing is tracked and there is no pull.
 */

/** Ends one tracked read. `staleFailed`: it failed while older data stays on screen. */
export type EndRead = (staleFailed: boolean) => void;

/** Resolves `true` when the reload succeeded. */
export type Reload = () => Promise<boolean>;

export type ScreenRefreshValue = {
  /** Bumped by every refresh. */
  refreshKey: number;
  /** Marks a read as in flight; call the returned function once it settles or is dropped. */
  begin: () => EndRead;
  /** Adds a shared reload to this screen's refresh. Same `id` twice counts once. Returns the unregister. */
  register: (id: string, reload: Reload) => () => void;
  /** The last refresh failed somewhere; the screen still shows what it had. */
  refreshFailed: boolean;
};

/** The pull-down gesture's side, for the page scroller. */
export type ScreenPull = {
  /** False outside a screen provider: there is nothing to pull. */
  available: boolean;
  /** A pull-down refresh is running (the spinner shows). */
  pulling: boolean;
  /** Starts a pull-down refresh. */
  pull: () => void;
};

/** A pull's spinner stays at least this long, so it never just flickers. */
const MIN_PULL_MS = 500;

const NOOP_END: EndRead = () => undefined;

const OUTSIDE_SCREEN: ScreenRefreshValue = {
  refreshKey: 0,
  begin: () => NOOP_END,
  register: () => () => undefined,
  refreshFailed: false,
};

const NO_PULL: ScreenPull = { available: false, pulling: false, pull: () => undefined };

// Not exported: reads go through useScreenRefresh(), the scroller through useScreenPull().
// Two contexts, so a pull's spinner state never re-renders every read.
const ScreenRefreshContext = createContext<ScreenRefreshValue>(OUTSIDE_SCREEN);
const ScreenPullContext = createContext<ScreenPull>(NO_PULL);

/**
 * One screen's refresh: a pull-down (with a spinner until every read is back)
 * and, silently, every time the screen is focused again. The first focus is
 * the mount, which loads anyway.
 */
export function ScreenRefreshProvider({ children }: { children: ReactNode }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const [pulling, setPulling] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  // Created once: `begin` and `register` keep their identity for the screen's life.
  const [tracker] = useState(createTracker);

  // Child effects run before this one, so by now every read the new key
  // started has called `begin`.
  useEffect(() => {
    tracker.committed();
  }, [refreshKey, tracker]);

  const running = useRef(false);
  const run = useCallback(
    async (withSpinner: boolean) => {
      if (running.current) return;
      running.current = true;
      const started = Date.now();
      if (withSpinner) setPulling(true);
      try {
        const outcome = tracker.start();
        setRefreshKey((key) => key + 1);
        const { failed } = await outcome;
        if (withSpinner) {
          const left = MIN_PULL_MS - (Date.now() - started);
          if (left > 0) await new Promise((resolve) => setTimeout(resolve, left));
        }
        setRefreshFailed(failed);
      } finally {
        running.current = false;
        if (withSpinner) setPulling(false);
      }
    },
    [tracker],
  );

  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!focusedBefore.current) {
        focusedBefore.current = true;
        return;
      }
      void run(false);
    }, [run]),
  );

  const value = useMemo(
    () => ({ refreshKey, begin: tracker.begin, register: tracker.register, refreshFailed }),
    [refreshKey, tracker, refreshFailed],
  );
  const pull = useMemo(() => ({ available: true, pulling, pull: () => void run(true) }), [pulling, run]);

  return (
    <ScreenRefreshContext.Provider value={value}>
      <ScreenPullContext.Provider value={pull}>{children}</ScreenPullContext.Provider>
    </ScreenRefreshContext.Provider>
  );
}

/** The bookkeeping behind one screen's refresh, outside React state. */
function createTracker() {
  let pending = 0;
  let failures = 0;
  let idleWaiters: (() => void)[] = [];
  let committedWaiters: (() => void)[] = [];
  const reloads = new Map<string, Reload>();

  const flushIdle = () => {
    if (pending > 0) return;
    const waiting = idleWaiters;
    idleWaiters = [];
    waiting.forEach((resolve) => resolve());
  };

  const begin = (): EndRead => {
    pending += 1;
    let ended = false;
    return (staleFailed) => {
      if (ended) return;
      ended = true;
      pending -= 1;
      if (staleFailed) failures += 1;
      flushIdle();
    };
  };

  const register = (id: string, reload: Reload) => {
    reloads.set(id, reload);
    return () => {
      if (reloads.get(id) === reload) reloads.delete(id);
    };
  };

  const committed = () => {
    const waiting = committedWaiters;
    committedWaiters = [];
    waiting.forEach((resolve) => resolve());
  };

  /** Call just before bumping the key: resolves once the screen is idle again. */
  const start = async (): Promise<{ failed: boolean }> => {
    failures = 0;
    const commit = new Promise<void>((resolve) => committedWaiters.push(resolve));
    const shared = Promise.all([...reloads.values()].map((reload) => reload().catch(() => false)));
    await commit;
    await new Promise<void>((resolve) => {
      idleWaiters.push(resolve);
      flushIdle();
    });
    const sharedOk = await shared;
    return { failed: failures > 0 || sharedOk.includes(false) };
  };

  return { begin, register, committed, start };
}

/** The enclosing screen's refresh. Safe anywhere: outside a screen it never changes. */
export function useScreenRefresh(): ScreenRefreshValue {
  return useContext(ScreenRefreshContext);
}

/** The enclosing screen's pull-down gesture, for its page scroller. */
export function useScreenPull(): ScreenPull {
  return useContext(ScreenPullContext);
}

/**
 * Joins a shared reload (a context's `refetch`) to the enclosing screen's
 * refresh, under a fixed `id` so several readers on one screen reload it once.
 */
export function useRegisterScreenReload(id: string, reload: Reload): void {
  const { register } = useScreenRefresh();
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  });
  useEffect(() => register(id, () => reloadRef.current()), [id, register]);
}
