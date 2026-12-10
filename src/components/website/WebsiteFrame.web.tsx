import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import type { WebsiteFrameProps } from './WebsiteFrame';

/**
 * The browser build: the page in an iframe that fills the screen under the
 * app header, so it opens in the same tab and the app stays around it.
 */
export function WebsiteFrame({ url, title }: WebsiteFrameProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <View style={styles.root}>
      <iframe src={url} title={title} onLoad={() => setLoaded(true)} style={frameStyle} />
      {loaded ? null : (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color={colors.primary[600]} />
        </View>
      )}
    </View>
  );
}

const frameStyle = {
  display: 'block',
  width: '100%',
  height: '100%',
  border: 'none',
  backgroundColor: colors.surface,
} as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
