import { useEffect, useRef, useState } from 'react';

import type { ActionCode } from '@/constants/actionCodes';
import { useScreenRefresh } from '@/context/ScreenRefreshContext';
import {
  callGateway,
  type ErrorDisplay,
  getErrorDisplay,
  type GatewayJData,
  type GatewayResponse,
  mapRows,
} from '@/services/gateway';

/**
 * Reads from the gateway — dropdowns, lists, profile data (docs/XYZ_INTEGRATION_GUIDE.md §5).
 *
 * Runs on mount and again whenever any input changes. Inputs are compared by
 * value, so an inline `jData` literal is fine, but keep values that change on
 * every render (timestamps, random ids) out of it. The previous result stays
 * visible while a refetch of the same request is in flight, and after one
 * that fails (`isError` is set, `data` keeps the last answer).
 *
 * `refreshKey` re-runs the same request whenever it changes, so one screen
 * can refresh several reads together (Track your route's polling). Inside a
 * screen the screen's own refresh (pull down, or coming back to it) re-runs
 * every read as well — see `ScreenRefreshContext`.
 */

export type FetchDataResult = {
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  data?: GatewayResponse;
  /** `JData` rows keyed by their headings. */
  parsedData?: Record<string, string>[];
  error?: unknown;
  errorDisplay?: ErrorDisplay;
  /** Runs the read again; resolves `true` once it succeeded, `false` if it failed. */
  refetch: () => Promise<boolean>;
};

type Settled = {
  requestKey: string;
  /** Which run answered: the `refetch` count, the caller's `refreshKey` and the screen's. */
  run: string;
  data?: GatewayResponse;
  error?: unknown;
};

export function useFetchData(
  actionCode: ActionCode,
  viewName: string,
  jData: GatewayJData,
  refreshKey = 0,
): FetchDataResult {
  const requestKey = JSON.stringify([actionCode, viewName, jData]);
  const [attempt, setAttempt] = useState(0);
  const screen = useScreenRefresh();
  const run = `${attempt}:${refreshKey}:${screen.refreshKey}`;
  const [settled, setSettled] = useState<Settled | null>(null);
  // `refetch` callers waiting for the next answer.
  const waiters = useRef<((ok: boolean) => void)[]>([]);
  // The last answer for this request, so a failed refetch keeps it.
  const lastData = useRef<{ requestKey: string; data: GatewayResponse } | null>(null);
  const { begin } = screen;

  useEffect(() => {
    // Read the inputs back from the key so the effect depends on their value,
    // not on the identity of a jData object rebuilt every render.
    const [code, view, params] = JSON.parse(requestKey) as [ActionCode, string, GatewayJData];
    const controller = new AbortController();
    const end = begin();

    const answer = (ok: boolean) => {
      const waiting = waiters.current;
      waiters.current = [];
      waiting.forEach((resolve) => resolve(ok));
    };

    callGateway(code, params, { viewName: view, signal: controller.signal }).then(
      (data) => {
        if (controller.signal.aborted) return;
        lastData.current = { requestKey, data };
        setSettled({ requestKey, run, data });
        end(false);
        answer(true);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const kept = lastData.current?.requestKey === requestKey ? lastData.current.data : undefined;
        setSettled({ requestKey, run, error, data: kept });
        end(kept !== undefined);
        answer(false);
      },
    );

    return () => {
      controller.abort();
      end(false);
    };
  }, [requestKey, run, begin]);

  // Nobody is left to answer a refetch once the hook is gone.
  useEffect(
    () => () => {
      const waiting = waiters.current;
      waiters.current = [];
      waiting.forEach((resolve) => resolve(false));
    },
    [],
  );

  const current = settled?.requestKey === requestKey ? settled : null;
  const done = current?.run === run;
  const failed = done && current.error !== undefined;

  return {
    isLoading: !done,
    isSuccess: done && !failed,
    isError: failed,
    data: current?.data,
    parsedData: current?.data ? mapRows(current.data) : undefined,
    error: failed ? current.error : undefined,
    errorDisplay: failed ? getErrorDisplay(current.error) : undefined,
    refetch: () =>
      new Promise<boolean>((resolve) => {
        waiters.current.push(resolve);
        setAttempt((count) => count + 1);
      }),
  };
}
