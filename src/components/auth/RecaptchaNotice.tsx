import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { RECAPTCHA_PRIVACY_URL, RECAPTCHA_TERMS_URL } from '@/config/recaptcha';
import { CAPTCHA_MESSAGES } from '@/constants/messages';
import { openExternalUrl } from '@/services/website';
import { colors, space } from '@/theme';

/**
 * Google's required line when the reCAPTCHA badge is hidden: "This site is
 * protected by reCAPTCHA and the Google Privacy Policy and Terms of Service
 * apply." Shown under each form's submit button by both `RecaptchaV3` files.
 */
export function RecaptchaNotice() {
  const [failure, setFailure] = useState<string | null>(null);

  const link = (url: string, label: string) => (
    <Text
      accessibilityRole="link"
      onPress={() => {
        setFailure(null);
        void openExternalUrl(url, CAPTCHA_MESSAGES.OPEN_FAILED).then(setFailure);
      }}
      style={styles.link}
    >
      {label}
    </Text>
  );

  return (
    <View style={styles.root}>
      <Text style={styles.text}>
        {CAPTCHA_MESSAGES.NOTICE_LEAD} {link(RECAPTCHA_PRIVACY_URL, CAPTCHA_MESSAGES.PRIVACY)} {CAPTCHA_MESSAGES.AND}{' '}
        {link(RECAPTCHA_TERMS_URL, CAPTCHA_MESSAGES.TERMS)} {CAPTCHA_MESSAGES.NOTICE_TAIL}
      </Text>
      {failure ? (
        <Text accessibilityRole="alert" style={styles.failure}>
          {failure}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.xs },
  text: { color: colors.textMuted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  link: { color: colors.textLink },
  failure: { color: colors.danger, fontSize: 12, textAlign: 'center' },
});
