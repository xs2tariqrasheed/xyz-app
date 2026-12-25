import { KeyboardAvoidingView, Platform, type ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/nav/AppHeader';
import { colors, contentMaxWidth, space } from '@/theme';

import { PageHeading, type PageHeadingProps } from './PageHeading';
import { RefreshFailedNotice } from './RefreshFailedNotice';
import { ScreenScrollView } from './ScreenScrollView';

export type ScreenProps = PageHeadingProps & {
  children: React.ReactNode;
  /** For screens that move the page themselves, e.g. back to the top on a new step. */
  scrollRef?: React.Ref<ScrollView>;
  /** Pull down to reload (on by default). Off for screens with nothing to load. */
  refreshable?: boolean;
  /** A bar pinned under the scrolling content, e.g. a phone's action bar. */
  footer?: React.ReactNode;
};

/**
 * Standard page: app header over a scrolling, width-capped content column
 * that opens with the page's heading.
 * The page reloads when pulled down and when the customer comes back to it.
 *
 * Screens with their own sticky footer (the reservation form) compose
 * `AppHeader` directly instead.
 */
export function Screen({ children, scrollRef, refreshable, footer, ...heading }: ScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <AppHeader />
      {/* Only the scroller lifts for the keyboard — the header stays put. */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenScrollView
          ref={scrollRef}
          refreshable={refreshable}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <View style={styles.page}>
            <PageHeading {...heading} />
            <RefreshFailedNotice />
            {children}
          </View>
        </ScreenScrollView>

        {footer ? (
          <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>
            <View style={styles.footerInner}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: space.lg, paddingTop: space.xl, paddingBottom: space.xxl },
  page: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', gap: space.lg },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
  },
  footerInner: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
});
