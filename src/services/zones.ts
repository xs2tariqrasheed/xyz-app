import { ACTION_CODES, DB_SUCCESS_CODE } from '@/constants/actionCodes';
import { type GatewayJData, type GatewayResponse, mapRowsByHeadings } from '@/services/gateway';
import type { StructuredPlace } from '@/services/places';

/**
 * Service-area zones for the two ends of a ride (reverse-engineer-implemented/guide/05,
 * 13). A stop with coordinates (a Google place, or a saved address once
 * geocoded) is zoned with `RES.S.GOOGLE_ZONE_NUM`; one without, by its street
 * with `RES.S.ZONE_THE_LOCATION`.
 *
 * An address that cannot be matched may still be booked, but only after the
 * customer acknowledges it (guide 13, `chkConfirmPickup`).
 */

export type Leg = 'pickup' | 'destination';

export type ZoneStatus = 'idle' | 'checking' | 'matched' | 'unmatched';

export type ZoneState = {
  status: ZoneStatus;
  /** `P_PICKUP_ZONE_NUM` / `P_DROPOFF_ZONE_NUM`; '' until a zone comes back. */
  zoneNum: string;
};

export const IDLE_ZONE: ZoneState = { status: 'idle', zoneNum: '' };

/** `P_PU_DO_TYPE`: "P" is the documented sample, "D" mirrors it for drop-off. */
const PU_DO_TYPE: Record<Leg, string> = { pickup: 'P', destination: 'D' };

/** Both zone codes answer under these headings (docs/XYZ_INTEGRATION_GUIDE.md §10). */
const ZONE_HEADINGS = ['o_code', 'o_message'] as const;

export type ZoneRequest = {
  actionCode: typeof ACTION_CODES.GOOGLE_ZONE_NUM | typeof ACTION_CODES.ZONE_THE_LOCATION;
  jData: GatewayJData;
};

/**
 * Which zone code to call for `place`, and with what: by its coordinates when
 * it has them, otherwise by its street. The old site zoned every saved address
 * by street, but `ZONE_THE_LOCATION` answers none today (guide §10). The ZIP
 * may be empty (a street without a house number): the gateway zones by the
 * coordinates alone.
 */
export function zoneRequest(place: StructuredPlace, leg: Leg): ZoneRequest {
  if (place.latitude && place.longitude) {
    return {
      actionCode: ACTION_CODES.GOOGLE_ZONE_NUM,
      jData: { P_LAT: place.latitude, P_LON: place.longitude, P_ZIP: place.zip },
    };
  }
  return {
    actionCode: ACTION_CODES.ZONE_THE_LOCATION,
    jData: {
      P_STREET_NUM: place.streetNumber,
      P_STREET_NAME: place.streetName,
      P_CITY_NAME: place.city,
      P_COUNTY_NAME: place.county,
      P_STATE_NAME: place.state,
      P_AIRPORT_NAME: place.kind === 'airport' ? place.airportName : '',
      P_LANDMARK_NAME: place.kind === 'landmark' ? place.landmarkName : '',
      P_PU_DO_TYPE: PU_DO_TYPE[leg],
    },
  };
}

/** `RES.S.GOOGLE_ZONE_NUM`'s `o_code` when `o_message` carries a zone number (guide §10). */
const GOOGLE_ZONE_FOUND_CODE = '1';

/**
 * Reads the answer of `actionCode`, whose `o_code` conventions differ (guide §10):
 * - `GOOGLE_ZONE_NUM` answers "1" with the zone in `o_message`. It has no
 *   documented "outside the area" answer, so any zone it returns is accepted.
 * - `ZONE_THE_LOCATION` answers `["", ""]` for every street tried so far.
 *
 * Any other code, an empty zone or no row is "unmatched": it fails closed into
 * the acknowledgement rather than silently booking an unknown address. A
 * missing heading throws `GatewayError('parsing')`, which the caller also
 * treats as no match.
 */
export function toZoneState(actionCode: ZoneRequest['actionCode'], response: GatewayResponse): ZoneState {
  // TODO(schema-unverified): ZONE_THE_LOCATION has never answered a match;
  // "0" + zone number in o_message is assumed. Confirm against guide §10.
  const foundCode = actionCode === ACTION_CODES.GOOGLE_ZONE_NUM ? GOOGLE_ZONE_FOUND_CODE : DB_SUCCESS_CODE;
  const row = mapRowsByHeadings(response, ZONE_HEADINGS)[0];
  const zoneNum = row?.o_message.trim();
  if (row?.o_code.trim() !== foundCode || !zoneNum) {
    return { status: 'unmatched', zoneNum: '' };
  }
  return { status: 'matched', zoneNum };
}
