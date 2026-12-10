import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useImperativeHandle } from 'react';

import { RecaptchaNotice } from '@/components/auth/RecaptchaNotice';
import { hasRecaptchaConfig, recaptchaSiteKey, type RecaptchaAction } from '@/config/recaptcha';
import { RecaptchaError, verifyRecaptcha } from '@/services/recaptcha';
import { executeRecaptcha, loadRecaptcha, showBadge } from '@/services/recaptchaLoader.web';

import type { RecaptchaV3Props } from './RecaptchaV3';

/**
 * reCAPTCHA v3 in the browser: the script runs in the page, Google's badge
 * shows while this form's screen is focused, and `verify` gets a token for the submit
 * and has the server check it. iOS and Android run the same script in a hidden
 * webview (`RecaptchaV3.tsx`).
 */
export function RecaptchaV3({ ref }: RecaptchaV3Props) {
  // Load early so the first submit does not wait for the script.
  useEffect(() => {
    if (hasRecaptchaConfig) loadRecaptcha(recaptchaSiteKey).catch(() => {});
  }, []);

  // Screens under a pushed screen stay mounted, so follow focus, not mount.
  useFocusEffect(useCallback(() => showBadge(), []));

  useImperativeHandle(ref, () => ({
    verify: (action: RecaptchaAction) => {
      if (!hasRecaptchaConfig) return Promise.reject(new RecaptchaError('unavailable'));
      return verifyRecaptcha(() => executeRecaptcha(recaptchaSiteKey, action), action);
    },
  }));

  return <RecaptchaNotice />;
}
