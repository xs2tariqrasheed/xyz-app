import { useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { GlobeGlyph, PinGlyph } from '@/components/ui/Glyph';
import { RadioGroup, type RadioOption } from '@/components/ui/RadioGroup';
import { SelectField, type SelectOption } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { FIELD_LIMITS } from '@/constants/fieldLimits';
import { MAILING_ADDRESS_MESSAGES as M } from '@/constants/messages';
import { COUNTRIES, US_STATES } from '@/data/regions';
import { breakpoints, colors, space } from '@/theme';
import { formatDialCode, normalizeIntlPhone } from '@/utils/contact';
import { formatUsPhone, toDigits } from '@/utils/phone';

import {
  isUnitedStates,
  type AddressType,
  type MailingAddress,
  type MailingAddressErrors,
} from './mailingAddress';

export type MailingAddressFormProps = {
  value: MailingAddress;
  onChange: (next: MailingAddress) => void;
  /** Only populated once the form has been submitted at least once. */
  errors: MailingAddressErrors;
};

const ADDRESS_TYPES: readonly RadioOption<AddressType>[] = [
  { value: 'office', label: M.ADDRESS_TYPE_OFFICE },
  { value: 'home', label: M.ADDRESS_TYPE_HOME },
];

export function MailingAddressForm({ value, onChange, errors }: MailingAddressFormProps) {
  const { width } = useWindowDimensions();
  const twoUp = width >= breakpoints.sm;

  const domestic = isUnitedStates(value);
  const patch = (next: Partial<MailingAddress>) => onChange({ ...value, ...next });

  const countryOptions = useMemo<readonly SelectOption<string>[]>(
    () => COUNTRIES.map((country) => ({ value: country, label: country })),
    [],
  );
  const stateOptions = useMemo<readonly SelectOption<string>[]>(
    () => US_STATES.map((state) => ({ value: state.code, label: state.name, description: state.code })),
    [],
  );

  // Inputs are sized by how much they hold: a 5-character field (building,
  // ZIP) is short and can sit beside its neighbour even on a phone; a
  // 30-character one (street, city, apartment) takes the room.
  const rowStyle = [styles.row, twoUp ? styles.rowWide : null];
  const pairStyle = [styles.row, styles.rowWide];
  const threeUp = width >= breakpoints.md;
  const postalStyle = domestic ? styles.shortField : styles.mediumField;
  const dialStyle = twoUp ? styles.dialField : styles.field;
  const intlNumberStyle = twoUp ? styles.wideField : styles.field;

  const cityField = (
    <TextField
      // Only shares a row from tablet width up; on its own it needs no flex.
      style={threeUp ? styles.wideField : undefined}
      label={M.CITY_LABEL}
      required
      value={value.city}
      onChangeText={(city) => patch({ city })}
      placeholder={M.CITY_PLACEHOLDER}
      maxLength={FIELD_LIMITS.CITY}
      autoCapitalize="words"
      autoComplete="postal-address-locality"
      textContentType="addressCity"
      error={errors.city}
    />
  );

  const stateField = domestic ? (
    <SelectField
      style={styles.mediumField}
      label={M.STATE_LABEL}
      required
      value={value.state}
      options={stateOptions}
      onChange={(state) => patch({ state })}
      icon={<PinGlyph color={colors.primary[600]} />}
      placeholder={M.STATE_PLACEHOLDER}
      sheetTitle={M.STATE_LABEL}
      searchPlaceholder={M.STATE_SEARCH}
      error={errors.state}
    />
  ) : (
    <TextField
      style={styles.mediumField}
      label={M.REGION_LABEL}
      required
      value={value.state}
      onChangeText={(state) => patch({ state })}
      placeholder={M.REGION_PLACEHOLDER}
      maxLength={FIELD_LIMITS.CITY}
      autoCapitalize="words"
      autoComplete="postal-address-region"
      textContentType="addressState"
      error={errors.state}
    />
  );

  const postalField = (
    <TextField
      style={postalStyle}
      label={domestic ? M.ZIP_LABEL : M.POSTAL_CODE_LABEL}
      required
      value={value.postalCode}
      onChangeText={(postalCode) =>
        patch({ postalCode: domestic ? toDigits(postalCode, FIELD_LIMITS.ZIP) : postalCode })
      }
      placeholder={domestic ? M.ZIP_PLACEHOLDER : M.POSTAL_CODE_PLACEHOLDER}
      maxLength={domestic ? FIELD_LIMITS.ZIP : FIELD_LIMITS.CITY}
      keyboardType={domestic ? 'number-pad' : 'default'}
      autoComplete="postal-code"
      textContentType="postalCode"
      error={errors.postalCode}
    />
  );

  return (
    <View style={styles.root}>
      <SelectField
        label={M.COUNTRY_LABEL}
        required
        value={value.country}
        options={countryOptions}
        onChange={(country) =>
          // The region field changes meaning with the country, so a switch
          // clears it rather than leaving a US code on a foreign address.
          patch({ country, state: country === value.country ? value.state : '' })
        }
        icon={<GlobeGlyph color={colors.primary[600]} />}
        placeholder={M.COUNTRY_PLACEHOLDER}
        sheetTitle={M.COUNTRY_LABEL}
        searchPlaceholder={M.COUNTRY_SEARCH}
        error={errors.country}
      />

      <View style={pairStyle}>
        <TextField
          style={styles.shortField}
          label={M.BUILDING_LABEL}
          required
          value={value.buildingNumber}
          onChangeText={(buildingNumber) =>
            patch({ buildingNumber: toDigits(buildingNumber, FIELD_LIMITS.BUILDING_NO) })
          }
          placeholder={M.BUILDING_PLACEHOLDER}
          keyboardType="number-pad"
          maxLength={FIELD_LIMITS.BUILDING_NO}
          error={errors.buildingNumber}
        />
        <TextField
          style={styles.wideField}
          label={M.STREET_LABEL}
          required
          value={value.streetName}
          onChangeText={(streetName) => patch({ streetName })}
          placeholder={M.STREET_PLACEHOLDER}
          maxLength={FIELD_LIMITS.STREET}
          autoCapitalize="words"
          autoComplete="street-address"
          textContentType="streetAddressLine1"
          error={errors.streetName}
        />
      </View>

      <View style={rowStyle}>
        <TextField
          style={styles.field}
          label={M.CROSS_STREET_LABEL}
          value={value.crossStreet}
          onChangeText={(crossStreet) => patch({ crossStreet })}
          placeholder={M.CROSS_STREET_PLACEHOLDER}
          maxLength={FIELD_LIMITS.MAILING_CROSS_STREET}
          autoCapitalize="words"
          autoComplete="address-line2"
          error={errors.crossStreet}
        />
        <TextField
          style={styles.field}
          label={M.UNIT_LABEL}
          value={value.unit}
          onChangeText={(unit) => patch({ unit })}
          placeholder={M.UNIT_PLACEHOLDER}
          maxLength={FIELD_LIMITS.UNIT}
          autoComplete="address-line2"
          textContentType="streetAddressLine2"
          error={errors.unit}
        />
      </View>

      {threeUp ? (
        <View style={pairStyle}>
          {cityField}
          {stateField}
          {postalField}
        </View>
      ) : (
        <>
          {cityField}
          <View style={pairStyle}>
            {stateField}
            {postalField}
          </View>
        </>
      )}

      <View style={styles.divider} />

      <TextField
        label={M.PHONE_LABEL}
        value={value.phone}
        onChangeText={(phone) => patch({ phone: formatUsPhone(phone) })}
        placeholder={M.PHONE_PLACEHOLDER}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        error={errors.phone}
      />

      <View style={styles.intl}>
        <Text style={styles.intlLabel}>{M.INTL_PHONE_TITLE}</Text>
        <View style={rowStyle}>
          <TextField
            style={dialStyle}
            label={M.INTL_DIAL_LABEL}
            value={value.intlDialCode}
            onChangeText={(intlDialCode) => patch({ intlDialCode: formatDialCode(intlDialCode) })}
            placeholder={M.INTL_DIAL_PLACEHOLDER}
            keyboardType="phone-pad"
            error={errors.intlDialCode}
          />
          <TextField
            style={intlNumberStyle}
            label={M.INTL_NUMBER_LABEL}
            value={value.intlPhone}
            onChangeText={(intlPhone) => patch({ intlPhone: normalizeIntlPhone(intlPhone) })}
            placeholder={M.INTL_NUMBER_PLACEHOLDER}
            keyboardType="phone-pad"
            error={errors.intlPhone}
          />
        </View>
      </View>

      <View style={styles.divider} />

      <RadioGroup
        label={M.ADDRESS_TYPE_LABEL}
        required
        value={value.addressType}
        options={ADDRESS_TYPES}
        onChange={(addressType) => patch({ addressType })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  row: { gap: space.lg },
  rowWide: { flexDirection: 'row', alignItems: 'flex-start' },
  field: { flex: 1 },
  /** Up to 5 characters: building number, US ZIP. */
  shortField: { flex: 1, maxWidth: 120 },
  /** State picker, region, international postal code. */
  mediumField: { flex: 1.5 },
  /** Up to 30 characters: street, city. */
  wideField: { flex: 2 },
  dialField: { flex: 1, maxWidth: 180 },

  divider: { height: 1, backgroundColor: colors.border, marginVertical: -space.xs },

  intl: { gap: space.sm },
  intlLabel: { color: colors.textStrong, fontSize: 13, fontWeight: '600', letterSpacing: 0.1 },
});
