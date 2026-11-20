import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { ChevronGlyph } from '@/components/ui/Glyph';
import { Sheet } from '@/components/ui/Sheet';
import { RESERVATION_INFO_MESSAGES, UI_MESSAGES } from '@/constants/messages';
import { colors, radii, space } from '@/theme';

export type InfoActionKey =
  | 'edit'
  | 'cancel'
  | 'track'
  | 'voucher'
  | 'receipt'
  | 'return'
  | 'repeat'
  | 'feedback'
  | 'ask';

export type InfoAction = {
  key: InfoActionKey;
  label: string;
  onPress: () => void;
  /** Destructive — red, and always placed last. */
  danger?: boolean;
  disabled?: boolean;
  /** Opens its own sheet, so the More sheet must be fully gone first (iOS can't stack modals). */
  opensSheet?: boolean;
};

export type RideState = {
  upcoming: boolean;
  finished: boolean;
  cancelled: boolean;
  hasReceipt: boolean;
};

/** The one action that leads, from the ride's state alone. */
export function mainActionKey({ upcoming, finished, cancelled, hasReceipt }: RideState): InfoActionKey {
  if (upcoming) return 'edit';
  if (cancelled) return 'repeat';
  if (finished) return hasReceipt ? 'receipt' : 'repeat';
  return 'track';
}

/** Splits the available actions into the leading one and the rest, destructive last. */
function split(actions: InfoAction[], mainKey: InfoActionKey) {
  const main =
    actions.find((action) => action.key === mainKey) ?? actions.find((action) => !action.danger) ?? null;
  const rest = actions.filter((action) => action !== main);
  const others = [...rest.filter((action) => !action.danger), ...rest.filter((action) => action.danger)];
  return { main, others };
}

type ActionsProps = { actions: InfoAction[]; mainKey: InfoActionKey };

/** Phones: the leading action and a "More" button, pinned under the page. */
export function ReservationActionBar({ actions, mainKey }: ActionsProps) {
  const [open, setOpen] = useState(false);
  const { main, others } = split(actions, mainKey);

  return (
    <View style={styles.bar}>
      {main ? (
        <Button
          label={main.label}
          variant={main.danger ? 'danger' : 'primary'}
          disabled={main.disabled}
          onPress={main.onPress}
          fill
        />
      ) : null}
      {others.length > 0 ? (
        <Button
          label={RESERVATION_INFO_MESSAGES.MORE_ACTIONS}
          variant="outline"
          onPress={() => setOpen(true)}
          fill={!main}
        />
      ) : null}

      <ReservationActionsSheet visible={open} actions={others} onClose={() => setOpen(false)} />
    </View>
  );
}

/** Long enough for the closing sheet's fade to finish before the next one presents. */
const IOS_MODAL_HANDOFF_MS = 350;

/** The ride's other actions, as a list in a bottom sheet. */
function ReservationActionsSheet({
  visible,
  actions,
  onClose,
}: {
  visible: boolean;
  actions: InfoAction[];
  onClose: () => void;
}) {
  const choose = (action: InfoAction) => {
    onClose();
    if (action.opensSheet && Platform.OS === 'ios') {
      setTimeout(action.onPress, IOS_MODAL_HANDOFF_MS);
    } else {
      action.onPress();
    }
  };

  return (
    <Sheet
      visible={visible}
      title={RESERVATION_INFO_MESSAGES.ACTIONS_TITLE}
      onClose={onClose}
      dismissLabel={UI_MESSAGES.CLOSE}
    >
      <View style={styles.list}>
        {actions.map((action, index) => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: !!action.disabled }}
            disabled={action.disabled}
            onPress={() => choose(action)}
            style={({ pressed }) => [
              styles.item,
              index > 0 ? styles.itemRuled : null,
              pressed ? styles.itemPressed : null,
            ]}
          >
            <Text
              style={[
                styles.itemLabel,
                action.danger ? styles.itemDanger : null,
                action.disabled ? styles.itemDisabled : null,
              ]}
            >
              {action.label}
            </Text>
            <ChevronGlyph direction="right" color={action.danger ? colors.danger : colors.textMuted} />
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

/** Wider screens: every action in a row at the end of the page, the destructive one set apart on the right. */
export function ReservationActionRow({ actions, mainKey }: ActionsProps) {
  const { main, others } = split(actions, mainKey);

  return (
    <View style={styles.row}>
      {main ? (
        <Button
          label={main.label}
          variant={main.danger ? 'danger' : 'primary'}
          disabled={main.disabled}
          onPress={main.onPress}
        />
      ) : null}
      {others.map((action) => (
        <Button
          key={action.key}
          label={action.label}
          variant={action.danger ? 'danger' : 'outline'}
          disabled={action.disabled}
          onPress={action.onPress}
          style={action.danger ? styles.rowDanger : null}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.md },

  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  item: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: colors.surface,
  },
  itemRuled: { borderTopWidth: 1, borderTopColor: colors.border },
  itemPressed: { backgroundColor: colors.surfaceSelected },
  itemLabel: { color: colors.textStrong, fontSize: 15, fontWeight: '600' },
  itemDanger: { color: colors.danger },
  itemDisabled: { color: colors.textDisabled },

  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.xs,
  },
  rowDanger: { marginLeft: 'auto' },
});
