import { Pressable } from 'react-native';

import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { COMMON_MESSAGES, RIDES_MESSAGES } from '@/constants/messages';
import type { RideStatus } from '@/services/rides';

const TONES: Record<RideStatus, BadgeTone> = {
  booked: 'info',
  'in-progress': 'accent',
  completed: 'success',
  canceled: 'muted',
};

export type RideStatusBadgeProps = {
  /** Picks the colour only. */
  status: RideStatus;
  /** The server's own word, shown as sent. */
  label: string;
  onPress?: () => void;
};

/** The ride's status pill; with `onPress` (a live ride) it opens Track your route. */
export function RideStatusBadge({ status, label, onPress }: RideStatusBadgeProps) {
  const badge = (
    <Badge
      label={label || COMMON_MESSAGES.NOT_AVAILABLE}
      tone={TONES[status]}
      pulse={status === 'in-progress'}
    />
  );
  if (!onPress) return badge;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={RIDES_MESSAGES.TRACK} hitSlop={8} onPress={onPress}>
      {badge}
    </Pressable>
  );
}
