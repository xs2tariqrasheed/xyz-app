import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, type ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { InfoCard, SplitInfoCard } from '@/components/reservation/info/InfoCard';
import { DriverCard } from '@/components/reservation/info/DriverCard';
import { InfoColumns, InfoList, RecordRow } from '@/components/reservation/info/InfoRow';
import { MessagesCard } from '@/components/reservation/info/MessagesCard';
import {
  type InfoAction,
  mainActionKey,
  ReservationActionBar,
  ReservationActionRow,
} from '@/components/reservation/info/ReservationActions';
import { CancelReservationSheet } from '@/components/rides/CancelReservationSheet';
import { RideQuestionSheet } from '@/components/rides/RideQuestionSheet';
import type { ReservationSectionId } from '@/components/reservation/sections';
import { RideStatusBadge } from '@/components/rides/RideStatusBadge';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { hasRateRideUrl } from '@/config/rateRide';
import { ACTION_CODES, GATEWAY_VIEW_NAME } from '@/constants/actionCodes';
import { COMMON_MESSAGES, RECEIPTS_MESSAGES, RESERVATION_INFO_MESSAGES, RESERVATION_MESSAGES, RIDES_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { useCommunicationLog } from '@/hooks/useCommunicationLog';
import { useFetchData } from '@/hooks/useFetchData';
import { useScreenClock } from '@/hooks/useScreenClock';
import { useOpenReservation } from '@/hooks/useReservationActions';
import { useOpenWebsite } from '@/hooks/useOpenWebsite';
import { useVehicleTypes } from '@/hooks/useReservationLookups';
import { useReservationRecord } from '@/hooks/useReservationRecord';
import { placeLocalityLine } from '@/services/places';
import {
  AIRPORT_PICKUP_OPTIONS,
  columnReadJData,
  type RecordStop,
  RESERVATION_COLUMN_IDS,
  toSingleColumnValue,
} from '@/services/reservation';
import { hasRideReceipt, hasVoucherNumber } from '@/services/rideDocument';
import { findVehicleType } from '@/services/vehicleTypes';
import { breakpoints, colors, radii, shadowValues, space } from '@/theme';
import { formatClockTime, formatFullDate } from '@/utils/datetime';
import { formatIntlPhone, formatUsPhone } from '@/utils/phone';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

/**
 * One reservation in full (reverse-engineer-implemented/guide/20): `RES.S.LOAD_RESERVATION`
 * for the record, `PROF.S.CAR_INFO` for the car and driver,
 * `RES.S.COMMUNICATION_LOG` for the messages sent, and the extra contact
 * stored on it (`RES.S.LOAD_RESERVATION_COLUMN_SINGLE_VALUE`).
 */
export default function ReservationInfoScreen() {
  const { rideno, updated } = useLocalSearchParams<{ rideno?: string; updated?: string }>();
  const reservationNumber = typeof rideno === 'string' ? rideno.trim() : '';

  if (reservationNumber) {
    return <LoadedReservation key={reservationNumber} reservationNumber={reservationNumber} updated={updated === '1'} />;
  }

  return (
    <InfoScreen>
      <Alert tone="info" message={RESERVATION_INFO_MESSAGES.NOT_FOUND} />
    </InfoScreen>
  );
}

/** The page frame; a phone gets the actions as a bar pinned under it. */
function InfoScreen({
  children,
  footer,
  scrollRef,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  scrollRef?: React.Ref<ScrollView>;
}) {
  return (
    <Screen title={RESERVATION_INFO_MESSAGES.SCREEN_TITLE} footer={footer} scrollRef={scrollRef}>
      <Stack.Screen options={{ title: RESERVATION_INFO_MESSAGES.SCREEN_TITLE }} />
      {children}
    </Screen>
  );
}

function LoadedReservation({ reservationNumber, updated }: { reservationNumber: string; updated: boolean }) {
  const { session } = useAuth();
  const loginId = session?.loginId ?? '';
  const router = useRouter();
  const openWebsite = useOpenWebsite();
  const { width } = useWindowDimensions();
  const roomy = width >= breakpoints.sm;
  const compact = width < breakpoints.md;

  const now = useScreenClock();
  const scrollRef = useRef<ScrollView>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [cancelling, setCancelling] = useState(false);
  const [asking, setAsking] = useState(false);
  const opener = useOpenReservation();

  const { record, failureMessage, isLoading, refetch } = useReservationRecord(reservationNumber);
  const vehicleTypes = useVehicleTypes();

  // Back from a one-section edit that saved: say so (adjusted during render,
  // so the notice is in the next paint), then reload the record and drop the
  // flag so a refresh does not say it again.
  const [seenUpdated, setSeenUpdated] = useState(false);
  if (updated !== seenUpdated) {
    setSeenUpdated(updated);
    if (updated) setNotice({ tone: 'success', message: RESERVATION_MESSAGES.RECEIPT_UPDATED });
  }
  useEffect(() => {
    if (!updated) return;
    void refetch();
    router.setParams({ updated: undefined });
  }, [updated, refetch, router]);

  // The notice heads the page; the customer may have acted from the bottom of it.
  useEffect(() => {
    if (notice) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [notice]);

  if (isLoading) {
    return (
      <InfoScreen>
        <View style={styles.state}>
          <ActivityIndicator color={colors.primary[600]} />
        </View>
      </InfoScreen>
    );
  }

  if (failureMessage || !record) {
    return (
      <InfoScreen>
        <Alert tone="danger" title={RESERVATION_INFO_MESSAGES.LOAD_FAILED_TITLE} message={failureMessage ?? ''} />
        <View style={[styles.retry, roomy ? styles.retryWide : null]}>
          <Button label={RESERVATION_INFO_MESSAGES.RETRY} onPress={refetch} />
        </View>
      </InfoScreen>
    );
  }

  const cancelled = record.status === 'canceled';
  const upcoming = record.status === 'booked' && (record.rideAt?.getTime() ?? 0) > now.getTime();
  const finished = record.status === 'completed';
  // The old site offers Track Your Route on every ride; one with no log yet shows the empty state.
  const trackable = !cancelled;
  const hasVoucher = hasVoucherNumber(record);
  const hasReceipt = hasRideReceipt(record);
  // Each card's Edit opens that section on its own; the action bar's Edit opens the full wizard.
  const editSection = (section: ReservationSectionId) =>
    upcoming ? () => void opener.open(record.reservationNumber, 'edit', section) : undefined;
  const { preferences, billing } = record;
  const carTypeLabel = findVehicleType(vehicleTypes.items, preferences.carType)?.label ?? '';
  const opening = opener.openingId !== null;
  const rideno = record.reservationNumber;

  // Same offers as before, in reading order; the layout below picks the one that leads.
  const offered: (InfoAction | false)[] = [
    upcoming && { key: 'edit', label: RESERVATION_INFO_MESSAGES.EDIT, disabled: opening, onPress: () => void opener.open(rideno, 'edit') },
    upcoming && { key: 'cancel', label: RESERVATION_INFO_MESSAGES.CANCEL, danger: true, opensSheet: true, onPress: () => setCancelling(true) },
    trackable && { key: 'track', label: RESERVATION_INFO_MESSAGES.TRACK, onPress: () => router.push({ pathname: '/track-ride', params: { rideno } }) },
    hasVoucher && { key: 'voucher', label: RESERVATION_INFO_MESSAGES.VOUCHER, onPress: () => router.push({ pathname: '/voucher', params: { rideno } }) },
    hasReceipt && { key: 'receipt', label: RECEIPTS_MESSAGES.VIEW, onPress: () => router.push({ pathname: '/receipt', params: { rideno } }) },
    !!record.destination && { key: 'return', label: RESERVATION_INFO_MESSAGES.RETURN_TRIP, disabled: opening, onPress: () => void opener.open(rideno, 'return') },
    { key: 'repeat', label: RESERVATION_INFO_MESSAGES.REPEAT, disabled: opening, onPress: () => void opener.open(rideno, 'repeat') },
    finished && hasRateRideUrl && {
      key: 'feedback',
      label: RESERVATION_INFO_MESSAGES.LEAVE_FEEDBACK,
      onPress: () => {
        setNotice(null);
        void openWebsite({ page: 'rateRide', rideNo: rideno }).then((failure) => failure && setNotice({ tone: 'danger', message: failure }));
      },
    },
    !(cancelled || finished) && { key: 'ask', label: RESERVATION_INFO_MESSAGES.ASK, opensSheet: true, onPress: () => setAsking(true) },
  ];
  const actions = offered.filter((action): action is InfoAction => action !== false);
  const mainKey = mainActionKey({ upcoming, finished, cancelled, hasReceipt });

  return (
    <InfoScreen
      scrollRef={scrollRef}
      footer={compact ? <ReservationActionBar actions={actions} mainKey={mainKey} /> : undefined}
    >
      <View style={styles.summary}>
        <View style={[styles.refs, roomy ? styles.refsWide : null]}>
          <Reference label={RESERVATION_INFO_MESSAGES.REF_RESERVATION} value={record.reservationNumber} prominent />
          <Reference label={RESERVATION_INFO_MESSAGES.REF_VOUCHER} value={record.voucherNumber} />
        </View>
        <RideStatusBadge status={record.status} label={record.statusLabel} />
      </View>

      {notice ? <Alert tone={notice.tone} message={notice.message} /> : null}
      {opener.error ? <Alert tone="danger" message={opener.error} /> : null}

      <InfoCard title={RESERVATION_INFO_MESSAGES.PASSENGER_TITLE} onEdit={editSection('passenger')}>
        <InfoColumns
          left={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.FIRST_NAME} value={record.firstName} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.LAST_NAME} value={record.lastName} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.RIDE_DATE} value={record.rideAt ? formatFullDate(record.rideAt) : ''} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.RIDE_TIME} value={record.rideAt ? formatClockTime(record.rideAt) : ''} />
            </InfoList>
          }
          right={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.ORIGINATE_DATE} value={record.originateOn ? formatFullDate(record.originateOn) : ''} />
              {/* The record stores the day only (`oeoriginatedatetime`, DD-MON-YY). */}
              <RecordRow label={RESERVATION_INFO_MESSAGES.ORIGINATE_TIME} value="" />
              <RecordRow label={RESERVATION_INFO_MESSAGES.OPERATOR_NAME} value={record.operatorName} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.STATUS} value={record.statusLabel} />
            </InfoList>
          }
        />
      </InfoCard>

      <SplitInfoCard
        onEdit={editSection('address')}
        left={{ title: RESERVATION_INFO_MESSAGES.PICKUP_ADDRESS_TITLE, content: <StopPane stop={record.pickup} pickup /> }}
        right={{
          title: RESERVATION_INFO_MESSAGES.DESTINATION_ADDRESS_TITLE,
          content: record.destination ? <StopPane stop={record.destination} /> : <AsDirected />,
        }}
      />

      <InfoCard title={RESERVATION_INFO_MESSAGES.BILLING_TITLE} onEdit={editSection('billing')}>
        <InfoColumns
          divider
          left={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.VOUCHER_NUMBER} value={billing.voucherNumber} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.INVOICE_NUMBER} value={billing.invoiceNumber} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.APPROVAL_DATE} value={billing.approvalDate} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.TRANSACTION_DATE} value={billing.transactionDate} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.TRANSACTION_AMOUNT} value={billing.transactionAmount} />
            </InfoList>
          }
          right={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.PAYMENT_METHOD} value={billing.paymentLabel} />
              {billing.accountNumber ? (
                <RecordRow label={RESERVATION_INFO_MESSAGES.ACCOUNT_NUMBER}>
                  <View style={styles.account}>
                    <Text style={styles.accountValue}>{billing.accountNumber}</Text>
                    {billing.vipNumber ? <Text style={styles.accountVip}>{RESERVATION_INFO_MESSAGES.VIP_NUMBER(billing.vipNumber)}</Text> : null}
                  </View>
                </RecordRow>
              ) : null}
              {billing.cardMasked ? (
                <RecordRow label={RESERVATION_INFO_MESSAGES.CARD} value={[billing.cardType, RESERVATION_INFO_MESSAGES.CARD_LAST4(billing.cardMasked.slice(-4))].filter(Boolean).join(' ')} />
              ) : null}
            </InfoList>
          }
        />
      </InfoCard>

      <DriverCard record={record} carTypeLabel={carTypeLabel} />

      <InfoCard title={RESERVATION_INFO_MESSAGES.PREFERENCES_TITLE} onEdit={editSection('preferences')}>
        <InfoColumns
          left={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.CAR_TYPE} value={carTypeLabel} />
              <RecordRow
                label={RESERVATION_INFO_MESSAGES.CALLBACK_US}
                value={preferences.phoneUs ? withExt(formatUsPhone(preferences.phoneUs), preferences.phoneUsExt) : ''}
              />
              <RecordRow
                label={RESERVATION_INFO_MESSAGES.INTL_PHONE}
                value={preferences.phoneIntl ? withExt(formatIntlPhone(preferences.phoneIntl), preferences.phoneIntlExt) : ''}
              />
              <RecordRow label={RESERVATION_INFO_MESSAGES.EMAIL}>
                <EmailLink address={preferences.email} />
              </RecordRow>
              <ExtraContact reservationNumber={record.reservationNumber} />
            </InfoList>
          }
          right={
            <InfoList>
              <RecordRow label={RESERVATION_INFO_MESSAGES.CONFIRMATION_BY} value={preferences.confirmByPhone ? RESERVATION_INFO_MESSAGES.CONFIRM_PHONE : RESERVATION_INFO_MESSAGES.CONFIRM_EMAIL} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.PASSENGERS} value={preferences.passengers} />
              <RecordRow label={RESERVATION_INFO_MESSAGES.STOPS} value={preferences.stops} />
              {preferences.ridePurpose ? (
                <RecordRow label={RESERVATION_MESSAGES.RIDE_PURPOSE_LABEL} value={preferences.ridePurpose} />
              ) : null}
            </InfoList>
          }
        />
      </InfoCard>

      {record.charges.length > 0 ? (
        <InfoCard title={RESERVATION_INFO_MESSAGES.CHARGES_TITLE}>
          <InfoList>
            {record.charges.map((charge) => (
              <RecordRow key={charge.label} label={charge.label} value={charge.amount} />
            ))}
          </InfoList>
        </InfoCard>
      ) : null}

      {cancelled ? (
        <InfoCard title={RESERVATION_INFO_MESSAGES.CANCEL_REASON}>
          {/* `LOAD_RESERVATION` sends no cancel-reason heading (guide §10). */}
          <Text style={styles.body}>{COMMON_MESSAGES.NOT_AVAILABLE}</Text>
        </InfoCard>
      ) : null}

      <Messages loginId={loginId} reservationNumber={record.reservationNumber} />

      {compact ? null : <ReservationActionRow actions={actions} mainKey={mainKey} />}

      <CancelReservationSheet
        reservationNumber={cancelling ? record.reservationNumber : null}
        onClose={() => setCancelling(false)}
        onCancelled={() => {
          setCancelling(false);
          setNotice({ tone: 'success', message: RIDES_MESSAGES.CANCEL_DONE });
          refetch();
        }}
      />

      <RideQuestionSheet
        reservationNumber={asking ? record.reservationNumber : null}
        onClose={() => setAsking(false)}
        onSent={(message) => setNotice({ tone: 'success', message })}
      />
    </InfoScreen>
  );
}

function withExt(number: string, ext: string): string {
  return ext ? `${number} ext. ${ext}` : number;
}

/** The Email CC / extra contact stored on the reservation, when there is one. */
function ExtraContact({ reservationNumber }: { reservationNumber: string }) {
  const { data } = useFetchData(
    ACTION_CODES.LOAD_RESERVATION_COLUMN_SINGLE_VALUE,
    GATEWAY_VIEW_NAME,
    columnReadJData(reservationNumber, RESERVATION_COLUMN_IDS.emailCc),
  );
  const value = data ? toSingleColumnValue(data) : '';
  return value ? <RecordRow label={RESERVATION_INFO_MESSAGES.EXTRA_CONTACT} value={value} /> : null;
}

function Messages({ loginId, reservationNumber }: { loginId: string; reservationNumber: string }) {
  return <MessagesCard log={useCommunicationLog(loginId, reservationNumber)} />;
}

/** One end of the ride. Blank lines stay visible so the shape never shifts. */
function StopPane({ stop, pickup }: { stop: RecordStop; pickup?: boolean }) {
  const { place, airport } = stop;
  const option = AIRPORT_PICKUP_OPTIONS.find((item) => item.value === airport.pickupOption)?.label;
  return (
    <InfoList>
      <RecordRow label={RESERVATION_INFO_MESSAGES.CITY_STATE} value={placeLocalityLine(place)} />
      {place.kind === 'airport' ? (
        <>
          <RecordRow label={RESERVATION_INFO_MESSAGES.AIRPORT} value={place.airportName} />
          <RecordRow label={RESERVATION_MESSAGES.AIRLINE_LABEL} value={airport.airline} />
          <RecordRow label={RESERVATION_MESSAGES.FLIGHT_LABEL} value={airport.flightNumber} />
          {pickup ? <RecordRow label={RESERVATION_MESSAGES.PICKUP_OPTION_LABEL} value={option ?? ''} /> : null}
        </>
      ) : place.kind === 'landmark' ? (
        <RecordRow label={RESERVATION_INFO_MESSAGES.LANDMARK} value={place.landmarkName} />
      ) : (
        <RecordRow label={RESERVATION_INFO_MESSAGES.STREET} value={[place.streetNumber, place.streetName].filter(Boolean).join(' ')} />
      )}
      <RecordRow label={RESERVATION_INFO_MESSAGES.CROSS_STREET_1} value={place.crossStreet} />
      <RecordRow label={RESERVATION_INFO_MESSAGES.CROSS_STREET_2} value={stop.crossStreet2} />
      <RecordRow label={RESERVATION_INFO_MESSAGES.PICKUP_POINT} value={place.pickupPoint || (pickup ? RESERVATION_INFO_MESSAGES.AS_DIRECTED : '')} />
      {stop.directions ? <RecordRow label={RESERVATION_INFO_MESSAGES.DIRECTIONS} value={stop.directions} /> : null}
    </InfoList>
  );
}

/** Stands in for the destination pane on an as-directed ride. */
function AsDirected() {
  return (
    <View style={styles.asDirected}>
      <Text style={styles.asDirectedTitle}>{RESERVATION_INFO_MESSAGES.AS_DIRECTED}</Text>
    </View>
  );
}

/** `Reservation# : W6081210500` — the identifiers that head the page. */
function Reference({ label, value, prominent }: { label: string; value: string; prominent?: boolean }) {
  const filled = value.trim().length > 0;

  return (
    <View style={styles.reference}>
      <Text style={styles.referenceLabel}>{label} :</Text>
      <Text
        style={[
          styles.referenceValue,
          prominent ? styles.referenceProminent : null,
          filled ? null : styles.referenceEmpty,
        ]}
        selectable={filled}
      >
        {filled ? value : RESERVATION_INFO_MESSAGES.NOT_ISSUED}
      </Text>
    </View>
  );
}

function EmailLink({ address }: { address: string }) {
  if (address.trim().length === 0) {
    return <Text style={styles.emailEmpty}>—</Text>;
  }

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Email ${address}`}
      onPress={() => {
        Linking.openURL(`mailto:${address}`).catch(() => {
          /* No mail client registered — nothing useful to say. */
        });
      }}
    >
      {({ pressed }) => (
        <Text style={[styles.email, pressed ? styles.emailPressed : null]}>
          {address}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  state: { paddingVertical: space.xxl, alignItems: 'center' },

  // The identifiers and status, framed like the cards below them.
  summary: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    boxShadow: shadowValues.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md + 2,
  },
  refs: { flex: 1, gap: space.xs },
  refsWide: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.xl },
  reference: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.sm },
  referenceLabel: { color: colors.textBody, fontSize: 14, fontWeight: '700' },
  referenceValue: { color: colors.textTitle, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },
  referenceProminent: { fontSize: 17 },
  referenceEmpty: { color: colors.textDisabled, fontWeight: '400', letterSpacing: 0 },

  account: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space.sm },
  accountValue: { color: colors.textStrong, fontSize: 14, fontWeight: '600' },
  accountVip: { color: colors.textMuted, fontSize: 13 },

  asDirected: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  asDirectedTitle: { color: colors.textStrong, fontSize: 15, fontWeight: '700' },

  email: { color: colors.textLink, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  emailPressed: { color: colors.textLinkHover },
  emailEmpty: { color: colors.textDisabled, fontSize: 14 },

  body: { color: colors.textBody, fontSize: 14, lineHeight: 20 },

  retry: { gap: space.md, marginTop: space.xs },
  retryWide: { flexDirection: 'row', justifyContent: 'center' },
});
