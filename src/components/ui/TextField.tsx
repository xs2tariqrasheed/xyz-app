import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { colors, focusedFieldStyle, nativeFocusRingReset, radii, space } from '@/theme';

import { Field } from './Field';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  hint?: string;
  /** Shown under the field and reddens the border. */
  error?: string;
  /** Lays the label out beside the input on tablet-and-wider viewports. */
  inline?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Applied to the input itself, e.g. a `minHeight` for a multi-line box. */
  inputStyle?: StyleProp<TextStyle>;
  /** A decorative icon drawn inside the field, before the text. */
  leading?: React.ReactNode;
};

/**
 * Text input. Focus is drawn with a brand border plus a 3px `--focus-ring`
 * halo, the same treatment as the theme page's focused field.
 *
 * Single line by default; pass `multiline` with an `inputStyle` height for a
 * box that takes a sentence or two.
 */
export function TextField({
  label,
  required,
  hint,
  error,
  inline,
  style,
  inputStyle,
  leading,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const state = [
    error ? styles.invalid : null,
    focused ? (error ? styles.focusedInvalid : styles.focused) : null,
  ];

  const input = (
    <TextInput
      // The visible label is a separate Text, so name the input explicitly.
      accessibilityLabel={label}
      {...inputProps}
      placeholderTextColor={colors.textDisabled}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={
        leading
          ? [styles.inputBare, inputStyle]
          : [styles.box, styles.input, ...state, inputProps.multiline ? styles.multiline : null, inputStyle]
      }
    />
  );

  return (
    <Field label={label} required={required} hint={hint} error={error} inline={inline} style={style}>
      {/* With a leading icon the border and focus halo move to a wrapper, so the
          icon sits inside the field; without one the input is the field, as before. */}
      {leading ? (
        <View style={[styles.box, styles.wrapper, ...state]}>
          <View style={styles.leading}>{leading}</View>
          {input}
        </View>
      ) : (
        input
      )}
    </Field>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
  },
  input: {
    ...nativeFocusRingReset,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 15,
    color: colors.textStrong,
  },
  invalid: { borderColor: colors.dangerBorder, backgroundColor: colors.dangerBg },
  focused: focusedFieldStyle,
  // Focus on an errored field keeps the danger tint but swaps the brand halo
  // for a danger one, so the ring never contradicts the message below.
  focusedInvalid: {
    borderColor: colors.danger,
    boxShadow: `0 0 0 3px ${colors.dangerBorder}`,
  },
  wrapper: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.md },
  leading: { marginRight: space.sm },
  inputBare: {
    ...nativeFocusRingReset,
    flex: 1,
    paddingVertical: space.md,
    paddingRight: space.md,
    fontSize: 15,
    color: colors.textStrong,
    backgroundColor: 'transparent',
  },
  // `textAlignVertical` is the Android-only knob that keeps the caret on the
  // first line; iOS and web already top-align a multiline input.
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
