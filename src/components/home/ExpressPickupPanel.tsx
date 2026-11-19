import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { RESERVATION_MESSAGES } from '@/constants/messages';
import { useReservation } from '@/context/ReservationContext';
import { useSavedPlaces } from '@/context/SavedPlacesContext';
import { formatAddress, type AddressSuggestion } from '@/services/places';
import { EXPRESS_DISPATCH_MINUTES } from '@/services/reservation';
import { colors, radii, space } from '@/theme';

import { HomePanel } from './HomePanel';
import { LocationSelect } from './LocationSelect';

export type ExpressPickupPanelProps = {
  style?: StyleProp<ViewStyle>;
};

/**
 * Express checkout for riders who always travel between the same places
 * (reverse-engineer-implemented/guide/06): pick both ends from the saved addresses
 * (`PROF.S.USER_ADDRESSES`) and a ready-now ride opens on Reservation's
 * preview, zoned and filled from the profile — one more tap books it.
 */
export function ExpressPickupPanel({ style }: ExpressPickupPanelProps) {
  const router = useRouter();
  const { places, isLoading, errorDisplay, refetch } = useSavedPlaces();
  const { startExpress } = useReservation();
  const [pickup, setPickup] = useState<AddressSuggestion | null>(null);
  const [dropoff, setDropoff] = useState<AddressSuggestion | null>(null);

  // Saved rows can repeat an address under different ids, so the ends are compared as the rider reads them.
  const sameEnds = pickup !== null && dropoff !== null && sameAddress(pickup, dropoff);
  const ready = pickup !== null && dropoff !== null && !sameEnds;

  const choosePickup = (option: AddressSuggestion) => {
    setPickup(option);
    if (dropoff && sameAddress(option, dropoff)) setDropoff(null);
  };

  const checkout = () => {
    if (!pickup || !dropoff) return;
    startExpress(pickup, dropoff);
    router.navigate('/reservation');
  };

  return (
    <HomePanel
      heading={RESERVATION_MESSAGES.EXPRESS_HEADING}
      barTitle={RESERVATION_MESSAGES.EXPRESS_BAR}
      style={style}
    >
      {isLoading && places.length === 0 ? (
        <ActivityIndicator color={colors.primary[600]} style={styles.loading} />
      ) : errorDisplay && places.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateText}>{RESERVATION_MESSAGES.EXPRESS_FAILED}</Text>
          <Button label={RESERVATION_MESSAGES.RETRY} variant="outline" onPress={refetch} />
        </View>
      ) : places.length === 0 ? (
        <Text style={styles.stateText}>{RESERVATION_MESSAGES.EXPRESS_EMPTY}</Text>
      ) : (
        <>
          <LocationSelect
            label={RESERVATION_MESSAGES.EXPRESS_PICKUP_LABEL}
            options={places}
            value={pickup}
            onChange={choosePickup}
            stop="pickup"
            disabledAddress={dropoff}
          />

          <LocationSelect
            label={RESERVATION_MESSAGES.EXPRESS_DROPOFF_LABEL}
            options={places}
            value={dropoff}
            onChange={setDropoff}
            stop="dropoff"
            disabledAddress={pickup}
          />

          {ready ? null : (
            <Notice
              tone="warning"
              title={RESERVATION_MESSAGES.EXPRESS_CHOOSE_BOTH_TITLE}
              message={RESERVATION_MESSAGES.EXPRESS_CHOOSE_BOTH}
            />
          )}

          <Button
            label={RESERVATION_MESSAGES.EXPRESS_BUTTON}
            size="lg"
            disabled={!ready}
            onPress={checkout}
          />

          <View style={styles.note}>
            <Text style={styles.noteText}>
              {RESERVATION_MESSAGES.EXPRESS_NOTE_LEAD}{' '}
              <Text style={styles.noteStrong}>{RESERVATION_MESSAGES.EXPRESS_NOTE_DISPATCHED}</Text>{' '}
              {RESERVATION_MESSAGES.EXPRESS_NOTE_DESTINATION}{' '}
              <Text style={styles.noteStrong}>
                {RESERVATION_MESSAGES.EXPRESS_NOTE_WITHIN(EXPRESS_DISPATCH_MINUTES)}
              </Text>{' '}
              {RESERVATION_MESSAGES.EXPRESS_NOTE_TAIL}
            </Text>
          </View>
        </>
      )}
    </HomePanel>
  );
}

const sameAddress = (a: AddressSuggestion, b: AddressSuggestion) => formatAddress(a) === formatAddress(b);

const styles = StyleSheet.create({
  loading: { paddingVertical: space.lg },
  state: { gap: space.md, alignItems: 'flex-start' },
  stateText: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  note: {
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
  },
  noteText: { color: colors.textBody, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  noteStrong: { color: colors.info, fontWeight: '700' },
});
