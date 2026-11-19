import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Field } from '@/components/ui/Field';
import { RouteStopGlyph } from '@/components/ui/RouteStopGlyph';
import { ADDRESS_FIELD_MESSAGES } from '@/constants/messages';
import { useAddressSuggestions } from '@/hooks/useAddressSuggestions';
import { formatAddress, MIN_QUERY_LENGTH, type AddressSuggestion } from '@/services/places';
import { colors, focusedFieldStyle, nativeFocusRingReset, radii, shadowValues, space, type RouteStop } from '@/theme';

export type AddressFieldProps = {
  label: string;
  placeholder: string;
  value: AddressSuggestion | null;
  onChange: (address: AddressSuggestion | null) => void;
  /** Which end of the ride this field sets — picks the icon in the leading well, matching the map's pin. */
  stop: RouteStop;
  required?: boolean;
  hint?: string;
  /** Fired when the text input takes focus — lets a parent highlight a group. */
  onFocus?: () => void;
  onBlur?: () => void;
  /**
   * The customer's own places (saved, profile and company addresses), listed
   * above the search results and filtered by what is typed.
   */
  savedOptions?: readonly AddressSuggestion[];
  /** Validation message under the field. */
  error?: string;
  style?: StyleProp<ViewStyle>;
};

/** The tallest the suggestion list grows; past this it scrolls. */
const LIST_MAX_HEIGHT = 300;
/** Share of the window the list may take on a tall screen. */
const LIST_SCREEN_SHARE = 0.4;
/** The list never shrinks below about three rows, even low on the screen. */
const LIST_MIN_HEIGHT = 160;
/**
 * Room kept free under the list: the gap above it plus a screen's bottom
 * action bar (the booking form's Back / Continue), which the list would
 * otherwise run under.
 */
const LIST_BOTTOM_RESERVE = 96;

/**
 * How long the list stays after the input blurs. On web a click on an option
 * moves focus off the input before the click lands; keeping the list mounted
 * this long lets the option's press complete. On native the list keeps taps
 * (`keyboardShouldPersistTaps`), so tapping an option does not blur at all.
 */
const BLUR_CLOSE_DELAY_MS = 200;

/**
 * On web, a press on the list (an option or its scrollbar) would move focus off
 * the input and close the list. Cancelling the mousedown keeps focus where it
 * is; the click still lands. react-native-web forwards `onMouseDown`, which
 * React Native's types do not declare.
 */
const KEEP_INPUT_FOCUS =
  Platform.OS === 'web' ? { onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault() } : {};

/**
 * Address input with Places autocomplete.
 *
 * A combobox, not a free-text field: typing only drives the search, and the
 * committed value changes when a suggestion is picked or the field is cleared.
 * Leaving without picking restores the committed address.
 */
export function AddressField({
  label,
  placeholder,
  value,
  onChange,
  stop,
  required,
  hint,
  onFocus,
  onBlur,
  savedOptions = [],
  error: fieldError,
  style,
}: AddressFieldProps) {
  const [query, setQuery] = useState(() => (value ? formatAddress(value) : ''));
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [committed, setCommitted] = useState(value);
  const { height } = useWindowDimensions();
  const rootRef = useRef<View>(null);
  // Where the field ends in the window, and the keyboard over it (native), so
  // the list fits the space that is actually left below the field.
  const [fieldBottom, setFieldBottom] = useState<number | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const listCeiling = Math.min(LIST_MAX_HEIGHT, Math.round(height * LIST_SCREEN_SHARE));
  const spaceBelow =
    fieldBottom === null ? listCeiling : height - fieldBottom - keyboardHeight - LIST_BOTTOM_RESERVE;
  const listMaxHeight = Math.max(LIST_MIN_HEIGHT, Math.min(listCeiling, Math.round(spaceBelow)));
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  useEffect(() => cancelClose, []);

  // The committed address as of the last render. The delayed close restores
  // from this, not from the value at blur time: the press that blurred the
  // field may have changed it (Swap does).
  const latestValue = useRef(value);
  useEffect(() => {
    latestValue.current = value;
  });

  const measureField = () => {
    // Moving from one address field to the other leaves the keyboard up, so no
    // show event follows; read its current size instead.
    if (Platform.OS !== 'web') setKeyboardHeight(Keyboard.isVisible() ? (Keyboard.metrics()?.height ?? 0) : 0);
    rootRef.current?.measureInWindow((_x, y, _width, fieldHeight) => setFieldBottom(y + fieldHeight));
  };

  // The keyboard opening can scroll the form and covers the bottom of the
  // screen, so the space below the field is measured again when it moves.
  useEffect(() => {
    if (!open || Platform.OS === 'web') return;
    const remeasure = () => {
      rootRef.current?.measureInWindow((_x, y, _width, fieldHeight) => setFieldBottom(y + fieldHeight));
    };
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', (event) => {
        setKeyboardHeight(event.endCoordinates.height);
        remeasure();
      }),
      Keyboard.addListener('keyboardDidHide', () => {
        setKeyboardHeight(0);
        remeasure();
      }),
    ];
    return () => {
      for (const subscription of subscriptions) subscription.remove();
    };
  }, [open]);

  // The parent can replace the value from outside — the swap button does. Sync
  // the text during render rather than in an effect.
  if (committed !== value) {
    setCommitted(value);
    setQuery(value ? formatAddress(value) : '');
  }

  // The committed address in the box is not a search: every saved place shows.
  const needle = query.trim().toLowerCase();
  const searching = needle.length > 0 && (!value || query !== formatAddress(value));
  const { suggestions, loading, error } = useAddressSuggestions(query, open && searching);
  const savedMatches = savedOptions.filter(
    (option) => !searching || formatAddress(option).toLowerCase().includes(needle),
  );
  const searchable = query.trim().length >= MIN_QUERY_LENGTH && searching;
  const showList = open && (searchable || savedMatches.length > 0);

  const select = (address: AddressSuggestion) => {
    cancelClose();
    setQuery(formatAddress(address));
    setOpen(false);
    onChange(address);
  };

  const clear = () => {
    cancelClose();
    setQuery('');
    setOpen(false);
    onChange(null);
  };

  return (
    <View ref={rootRef} style={[styles.root, showList ? styles.rootRaised : null, style]}>
      <Field label={label} required={required} hint={hint} error={fieldError}>
        <View style={[styles.control, focused ? styles.controlFocused : null]}>
          <View style={styles.marker}>
            <RouteStopGlyph stop={stop} size={18} />
          </View>

          <TextInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              // A pick closes the list but keeps focus here; typing again reopens it.
              setOpen(true);
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textDisabled}
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="search"
            accessibilityLabel={label}
            onFocus={() => {
              cancelClose();
              measureField();
              setFocused(true);
              setOpen(true);
              onFocus?.();
            }}
            onBlur={() => {
              setFocused(false);
              onBlur?.();
              cancelClose();
              closeTimer.current = setTimeout(() => {
                closeTimer.current = null;
                setOpen(false);
                // Nothing was picked, so fall back to the committed address.
                const current = latestValue.current;
                setQuery(current ? formatAddress(current) : '');
              }, BLUR_CLOSE_DELAY_MS);
            }}
            style={styles.input}
          />

          {loading ? <ActivityIndicator size="small" color={colors.primary[500]} /> : null}

          {query.length > 0 && !loading ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Clear ${label}`}
              onPress={clear}
              style={({ pressed }) => [styles.clear, pressed ? styles.clearPressed : null]}
            >
              <Text style={styles.clearGlyph}>✕</Text>
            </Pressable>
          ) : null}
        </View>
      </Field>

      {showList ? (
        <View style={[styles.dropdown, { maxHeight: listMaxHeight }]} {...KEEP_INPUT_FOCUS}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator
          >
            {savedMatches.length > 0 ? (
              <Text style={styles.groupLabel}>{ADDRESS_FIELD_MESSAGES.SAVED_GROUP}</Text>
            ) : null}
            {savedMatches.map((option, index) => (
              <Option
                key={option.placeId}
                suggestion={option}
                divided={index > 0}
                onSelect={select}
              />
            ))}

            {searchable && error ? <Text style={styles.error}>{error}</Text> : null}

            {searchable && !error && suggestions.length === 0 && !loading && savedMatches.length === 0 ? (
              <Text style={styles.empty}>{ADDRESS_FIELD_MESSAGES.NO_MATCHES}</Text>
            ) : null}

            {searchable
              ? suggestions.map((suggestion, index) => (
                  <Option
                    key={suggestion.placeId}
                    suggestion={suggestion}
                    divided={index > 0 || savedMatches.length > 0}
                    onSelect={select}
                  />
                ))
              : null}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

function Option({
  suggestion,
  divided,
  onSelect,
}: {
  suggestion: AddressSuggestion;
  divided: boolean;
  onSelect: (suggestion: AddressSuggestion) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={formatAddress(suggestion)}
      // A press, not a press-in: a drag that starts on an option scrolls the list.
      onPress={() => onSelect(suggestion)}
      style={({ pressed }) => [
        styles.option,
        divided ? styles.optionDivided : null,
        pressed ? styles.optionPressed : null,
      ]}
    >
      <Text style={styles.optionPrimary} numberOfLines={1}>
        {suggestion.primary}
      </Text>
      {suggestion.secondary ? (
        <Text style={styles.optionSecondary} numberOfLines={1}>
          {suggestion.secondary}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // zIndex orders on iOS and web; Android needs elevation to match.
  root: { position: 'relative', zIndex: 1 },
  rootRaised: { zIndex: 30, elevation: 30 },

  control: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md - 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: 50,
  },
  controlFocused: focusedFieldStyle,
  marker: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  input: { ...nativeFocusRingReset, flex: 1, fontSize: 15, color: colors.textStrong },
  clear: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearPressed: { backgroundColor: colors.border },
  clearGlyph: { color: colors.textBody, fontSize: 11, fontWeight: '700', lineHeight: 14 },

  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    overflow: 'hidden',
    boxShadow: shadowValues.md,
  },
  option: { paddingHorizontal: space.md, paddingVertical: space.sm },
  optionDivided: { borderTopWidth: 1, borderTopColor: colors.surfaceSunken },
  optionPressed: { backgroundColor: colors.surfaceSelected },
  optionPrimary: { color: colors.textStrong, fontSize: 14, fontWeight: '600' },
  optionSecondary: { color: colors.textMuted, fontSize: 12, marginTop: 1 },

  error: { color: colors.danger, fontSize: 13, padding: space.md },
  empty: { color: colors.textMuted, fontSize: 13, padding: space.md },
  groupLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    backgroundColor: colors.surfaceSunken,
    paddingHorizontal: space.md,
    paddingVertical: 6,
  },
});
