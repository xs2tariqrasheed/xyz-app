/** The six parts of a reservation, in the order the customer fills them in. */

import { RESERVATION_MESSAGES } from '@/constants/messages';

export type ReservationSectionId =
  | 'passenger'
  | 'address'
  | 'billing'
  | 'preferences'
  | 'confirm'
  | 'receipt';

export type ReservationSection = {
  id: ReservationSectionId;
  /** Full heading on the section card. */
  title: string;
  /** Condensed label for the step rail, where space is tight. */
  short: string;
};

export const RESERVATION_SECTIONS: readonly ReservationSection[] = [
  {
    id: 'passenger',
    title: RESERVATION_MESSAGES.SECTION_PASSENGER,
    short: RESERVATION_MESSAGES.SECTION_PASSENGER_SHORT,
  },
  {
    id: 'address',
    title: RESERVATION_MESSAGES.SECTION_ADDRESS,
    short: RESERVATION_MESSAGES.SECTION_ADDRESS_SHORT,
  },
  {
    id: 'billing',
    title: RESERVATION_MESSAGES.SECTION_BILLING,
    short: RESERVATION_MESSAGES.SECTION_BILLING_SHORT,
  },
  {
    id: 'preferences',
    title: RESERVATION_MESSAGES.SECTION_PREFERENCES,
    short: RESERVATION_MESSAGES.SECTION_PREFERENCES_SHORT,
  },
  {
    id: 'confirm',
    title: RESERVATION_MESSAGES.SECTION_PREVIEW,
    short: RESERVATION_MESSAGES.SECTION_PREVIEW_SHORT,
  },
  {
    id: 'receipt',
    title: RESERVATION_MESSAGES.SECTION_RECEIPT,
    short: RESERVATION_MESSAGES.SECTION_RECEIPT_SHORT,
  },
];

/**
 * Position of a section in the flow.
 *
 * Callers that need a step number ask by id rather than counting, so inserting
 * a step cannot silently renumber anyone.
 */
export function sectionIndex(id: ReservationSectionId): number {
  return RESERVATION_SECTIONS.findIndex((section) => section.id === id);
}
