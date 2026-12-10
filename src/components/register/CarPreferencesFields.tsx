import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DropdownField } from '@/components/ui/DropdownField';
import { PasswordField } from '@/components/ui/PasswordField';
import { PhoneField } from '@/components/ui/PhoneField';
import { TextField } from '@/components/ui/TextField';
import { REGISTER_MESSAGES } from '@/constants/messages';
import { breakpoints, colors, space } from '@/theme';
import { digitsOnly } from '@/utils/phone';

import {
  type CarPreferences,
  type CarPreferencesErrors,
  IVR_PIN_LENGTH,
  PREFERRED_FLEET_OPTIONS,
} from './registration';

export type CarPreferencesFieldsProps = {
  value: CarPreferences;
  onChange: (next: CarPreferences) => void;
  errors: CarPreferencesErrors;
};

/** The optional car preferences saved with a new profile. */
export function CarPreferencesFields({ value, onChange, errors }: CarPreferencesFieldsProps) {
  const { width } = useWindowDimensions();
  const rowStyle = [styles.row, width >= breakpoints.sm ? styles.rowWide : null];

  const patch = (next: Partial<CarPreferences>) => onChange({ ...value, ...next });

  return (
    <View style={styles.root}>
      <Text style={styles.heading}>{REGISTER_MESSAGES.CAR_PREFERENCES_TITLE}</Text>

      <View style={rowStyle}>
        <DropdownField
          style={styles.field}
          label={REGISTER_MESSAGES.PREFERRED_FLEET_LABEL}
          value={value.preferredFleet}
          options={PREFERRED_FLEET_OPTIONS}
          onChange={(preferredFleet) => patch({ preferredFleet })}
          placeholder={REGISTER_MESSAGES.PREFERRED_FLEET_PLACEHOLDER}
        />
        <TextField
          style={styles.field}
          label={REGISTER_MESSAGES.CAR_YEAR_LABEL}
          value={value.carYear}
          onChangeText={(carYear) => patch({ carYear: digitsOnly(carYear).slice(0, 4) })}
          error={errors.carYear}
          placeholder={REGISTER_MESSAGES.CAR_YEAR_PLACEHOLDER}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={4}
          returnKeyType="next"
        />
      </View>

      <View style={rowStyle}>
        <PhoneField
          style={styles.field}
          label={REGISTER_MESSAGES.CAR_PHONE_LABEL}
          variant="us"
          value={value.carPhone}
          onChange={(carPhone) => patch({ carPhone })}
          error={errors.carPhone}
          withExtension={false}
        />
        <PasswordField
          style={styles.field}
          label={REGISTER_MESSAGES.IVR_PIN_LABEL}
          value={value.ivrPin}
          onChangeText={(ivrPin) => patch({ ivrPin: digitsOnly(ivrPin).slice(0, IVR_PIN_LENGTH) })}
          error={errors.ivrPin}
          placeholder={REGISTER_MESSAGES.IVR_PIN_PLACEHOLDER}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={IVR_PIN_LENGTH}
          autoComplete="off"
          returnKeyType="done"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  heading: { color: colors.textStrong, fontSize: 15, fontWeight: '700' },
  row: { gap: space.lg },
  rowWide: { flexDirection: 'row', alignItems: 'flex-start' },
  field: { flex: 1 },
});
