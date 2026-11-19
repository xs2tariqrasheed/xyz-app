import { Notice } from '@/components/ui/Notice';
import { COMMON_MESSAGES } from '@/constants/messages';
import { useScreenRefresh } from '@/context/ScreenRefreshContext';

/**
 * Shown at the top of a page when its last refresh failed. The screen keeps
 * the answers it already had; the next refresh that succeeds clears it.
 */
export function RefreshFailedNotice() {
  const { refreshFailed } = useScreenRefresh();
  return refreshFailed ? <Notice tone="warning" title={COMMON_MESSAGES.REFRESH_FAILED} /> : null;
}
