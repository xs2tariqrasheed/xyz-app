import { Image } from 'expo-image';
import { KeyboardAvoidingView, Platform, type ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenScrollView } from '@/components/layout/ScreenScrollView';
import { AuthFooter } from '@/components/website/AuthFooter';
import { authCardMaxWidth, colors, formMaxWidth, space } from '@/theme';

/** A misty city skyline behind the signed-out forms. */
const BACKGROUND = require('../../../assets/images/auth-background.png');

export type AuthScreenProps = {
  children: React.ReactNode;
  /** `narrow` for a single short form (Log in); `wide` for the registration wizard. */
  width?: 'narrow' | 'wide';
  /** For screens that move the page themselves, e.g. back to the top on a new step. */
  scrollRef?: React.Ref<ScrollView>;
};

/**
 * Page for the signed-out forms: no app header or navigation, just the form
 * over a misty city skyline, with the website links under it.
 *
 * A narrow form sits in the middle of the window; the wizard starts at the
 * top, so its steps don't jump up and down as their heights change.
 */
export function AuthScreen({ children, width = 'narrow', scrollRef }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  const narrow = width === 'narrow';

  return (
    <View style={styles.root}>
      {/* Fixed behind the scroller, so the form moves over a still skyline. */}
      <Image
        source={BACKGROUND}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        accessible={false}
        aria-hidden
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenScrollView
          ref={scrollRef}
          refreshable={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            narrow ? styles.contentCentred : null,
            { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xxl },
          ]}
        >
          <View style={[styles.column, { maxWidth: narrow ? authCardMaxWidth : formMaxWidth }]}>
            {children}
            <AuthFooter />
          </View>
        </ScreenScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary[50] },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: space.lg },
  contentCentred: { justifyContent: 'center' },
  column: { width: '100%', alignSelf: 'center', gap: space.lg },
});
