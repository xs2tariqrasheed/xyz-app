import { StyleSheet, Text, View } from "react-native";

import type { BillingMethodValue } from "@/components/reservation/BillingMethodSection";
import type { PassengerRideInfoValue } from "@/components/reservation/PassengerRideInfoSection";
import type { PreferencesValue } from "@/components/reservation/PreferencesSection";
import { DetailsCard, type DetailGroup } from "@/components/reservation/preview/DetailsCard";
import { InitialsAvatar } from "@/components/reservation/preview/PreviewParts";
import { TripCard } from "@/components/reservation/preview/TripCard";
import type { RideAddressInfoValue } from "@/components/reservation/RideAddressInfoSection";
import { sectionIndex, type ReservationSectionId } from "@/components/reservation/sections";
import { BILLING_LABELS, EMPTY, formatCard, formatPhone } from "@/components/reservation/summaryFormat";
import { BuildingGlyph, CardGlyph, CarGlyph, CheckGlyph, MailGlyph } from "@/components/ui/Glyph";
import { PREVIEW_MESSAGES as P, RESERVATION_MESSAGES } from "@/constants/messages";
import { ccEmailList } from "@/services/reservation";
import { colors, space } from "@/theme";

export type ReservationConfirmSectionProps = {
  info: PassengerRideInfoValue;
  addresses: RideAddressInfoValue;
  billing: BillingMethodValue;
  preferences: PreferencesValue;
  /** Display name of the chosen car type (from `RES.S.VEHICLE_TYPE`). */
  carLabel: string;
  /** Who the ride is booked for, when it is not the customer themselves. */
  bookingForLabel?: string;
  /** Saving changes to an existing reservation rather than booking a new one. */
  editing?: boolean;
  /** Jumps back to the step that owns a group, from its Edit link. */
  onEdit: (index: number) => void;
};

/** "1 passenger", "2 stops". */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** A labelled value, or '' when there is no value, so the summary leaves it out. */
const labelled = (label: string, value: string) => (value.trim() && value !== EMPTY ? `${label} ${value.trim()}` : "");

/**
 * The last look before booking: the trip first — when, from where, to where,
 * on the map — then one card summing up the passenger, vehicle, payment and
 * contact details, each with an Edit link back to its step.
 *
 * Only what was given is shown; optional answers left blank are left out.
 */
export function ReservationConfirmSection({
  info,
  addresses,
  billing,
  preferences,
  carLabel,
  bookingForLabel,
  editing,
  onEdit,
}: ReservationConfirmSectionProps) {
  const editStep = (id: ReservationSectionId) => () => onEdit(sectionIndex(id));

  const name = `${info.firstName} ${info.lastName}`.trim();
  const paysByAccount = billing.method !== "card";
  const paysByCard = billing.method !== "corporate";
  const card = paysByCard ? formatCard(billing.card.number || billing.cardOnFile) : "";

  const groups: DetailGroup[] = [
    {
      key: "passenger",
      title: P.PASSENGER_TITLE,
      icon: <InitialsAvatar name={name} />,
      primary: name || EMPTY,
      secondary: [bookingForLabel ? `${RESERVATION_MESSAGES.BOOKING_FOR_LABEL}: ${bookingForLabel}` : ""],
      onEdit: editStep("passenger"),
    },
    {
      key: "vehicle",
      title: P.VEHICLE_TITLE,
      icon: <CarGlyph />,
      primary: [
        carLabel || EMPTY,
        count(preferences.passengers, P.PASSENGER_ONE, P.PASSENGER_MANY),
        preferences.stops > 0 ? count(preferences.stops, P.STOP_ONE, P.STOP_MANY) : "",
      ]
        .filter(Boolean)
        .join(" · "),
      secondary: [preferences.ridePurpose],
      onEdit: editStep("preferences"),
    },
    {
      key: "payment",
      title: P.PAYMENT_TITLE,
      icon: paysByAccount ? <BuildingGlyph /> : <CardGlyph />,
      primary: BILLING_LABELS[billing.method],
      secondary: [
        paysByAccount ? labelled(P.ACCOUNT, billing.accountNumber) : "",
        paysByAccount ? labelled(P.VIP, billing.vipNumber) : "",
        card === EMPTY ? "" : card,
        paysByCard && billing.card.number ? labelled(P.EXPIRES, billing.card.expiry) : "",
      ],
      onEdit: editStep("billing"),
    },
    {
      key: "contact",
      title: P.CONTACT_TITLE,
      icon: <MailGlyph />,
      primary: preferences.email.trim() || EMPTY,
      secondary: [
        preferences.confirmByPhone ? P.CONFIRM_BY_PHONE : P.CONFIRM_BY_EMAIL,
        labelled(`${P.CC}:`, ccEmailList(preferences.ccEmails).join(", ")),
        labelled(`${P.CALLBACK_US}:`, formatPhone(preferences.callbackUs)),
        labelled(`${P.CALLBACK_INTL}:`, formatPhone(preferences.callbackIntl)),
      ],
      onEdit: editStep("preferences"),
    },
  ];

  return (
    <View style={styles.root}>
      <TripCard
        info={info}
        addresses={addresses}
        onEditWhen={editStep("passenger")}
        onEditRoute={editStep("address")}
      />

      <DetailsCard groups={groups} />

      <View style={styles.note}>
        <CheckGlyph color={colors.success} size={14} />
        <Text style={styles.noteText}>
          {editing ? RESERVATION_MESSAGES.EDIT_PREVIEW_NOTE : RESERVATION_MESSAGES.PREVIEW_NOTE}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  note: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm },
  noteText: { color: colors.textMuted, fontSize: 13 },
});
