import { useState } from 'react';

import { useScreenRefresh } from '@/context/ScreenRefreshContext';

/**
 * One "now" for a whole screen, so everything it buckets by time agrees.
 * It moves forward with each refresh of the screen (pull down, or coming
 * back), so a refreshed list is sorted against the time it was refreshed.
 */
export function useScreenClock(): Date {
  const { refreshKey } = useScreenRefresh();
  const [clock, setClock] = useState(() => ({ key: refreshKey, now: new Date() }));
  if (clock.key !== refreshKey) setClock({ key: refreshKey, now: new Date() });
  return clock.key === refreshKey ? clock.now : new Date();
}
