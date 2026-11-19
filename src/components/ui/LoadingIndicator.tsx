import { ActivityIndicator, StyleSheet } from 'react-native';

import { colors, space } from '@/theme';

/**
 * The spinner a form section shows while the data it is built from loads —
 * no text beside it, so the section doesn't fill with noise.
 */
export function LoadingIndicator({ label }: { label: string }) {
  return <ActivityIndicator color={colors.primary[600]} accessibilityLabel={label} style={styles.spinner} />;
}

const styles = StyleSheet.create({
  spinner: { alignSelf: 'flex-start', paddingVertical: space.md },
});
