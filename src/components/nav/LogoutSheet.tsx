import { StyleSheet, Text } from 'react-native';

import { Sheet } from '@/components/ui/Sheet';
import { NAV_MESSAGES } from '@/constants/messages';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/theme';

export type LogoutSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** Asks before logging out, from the header's button and the menu drawer's row. */
export function LogoutSheet({ visible, onClose }: LogoutSheetProps) {
  const { signOut } = useAuth();

  return (
    <Sheet
      visible={visible}
      title={NAV_MESSAGES.LOG_OUT}
      onClose={onClose}
      onConfirm={() => {
        onClose();
        void signOut();
      }}
      confirmLabel={NAV_MESSAGES.LOG_OUT}
      confirmVariant="danger"
    >
      <Text style={styles.text}>{NAV_MESSAGES.LOG_OUT_CONFIRM}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.textBody, fontSize: 14, lineHeight: 20 },
});
