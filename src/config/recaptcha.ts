import { Platform } from 'react-native';

/**
 * Google reCAPTCHA v3 (score based, no checkbox) configuration, read from
 * `.env`:
 *
 *     EXPO_PUBLIC_RECAPTCHA_SITE_KEY=6L...
 *     EXPO_PUBLIC_RECAPTCHA_VERIFY_URL=https://…/api/verify-recaptcha
 *
 * Expo inlines `EXPO_PUBLIC_*` variables at build time, so the references
 * below must stay static dot notation — `process.env['...']` is not
 * substituted.
 *
 * The secret key is NOT here: it lives only on the server
 * (`api/verify-recaptcha.ts`), which checks each token with Google.
 */
const rawSiteKey = process.env.EXPO_PUBLIC_RECAPTCHA_SITE_KEY;
const rawVerifyUrl = process.env.EXPO_PUBLIC_RECAPTCHA_VERIFY_URL;

export const recaptchaSiteKey = rawSiteKey?.trim() ?? '';

const configuredVerifyUrl = rawVerifyUrl?.trim() ?? '';

/**
 * A web build is served by the same Vercel deploy as `api/verify-recaptcha.ts`,
 * so it calls the function on its own origin — whichever domain it is opened
 * on — and ignores EXPO_PUBLIC_RECAPTCHA_VERIFY_URL. A value baked in for
 * another host (or `localhost:3009` from a local `.env`) cannot break it.
 * The web dev server (`expo start --web`) has no such function, so it keeps
 * the configured URL (the dev verify server on port 3009).
 */
const verifiesOnOwnOrigin = Platform.OS === 'web' && !__DEV__;

export const recaptchaVerifyUrl = verifiesOnOwnOrigin ? '/api/verify-recaptcha' : configuredVerifyUrl;

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

/**
 * The page origin the native widget is loaded under. Google only serves the
 * widget on hosts listed for the key, so this host must be on that list.
 * Native only — the web widget runs in the page itself.
 */
export const recaptchaBaseUrl = originOf(configuredVerifyUrl);

/**
 * The action names sent with each token. Google reports the action back and
 * `api/verify-recaptcha.ts` checks it, so its ALLOWED_ACTIONS must list the
 * same values.
 */
export const RECAPTCHA_ACTIONS = {
  LOGIN: 'login',
  FORGOT_PASSWORD: 'forgot_password',
  REGISTER: 'register',
} as const;

export type RecaptchaAction = (typeof RECAPTCHA_ACTIONS)[keyof typeof RECAPTCHA_ACTIONS];

/** Google's pages the notice links to (required when the badge is hidden). */
export const RECAPTCHA_PRIVACY_URL = 'https://policies.google.com/privacy';
export const RECAPTCHA_TERMS_URL = 'https://policies.google.com/terms';

/** False until the values this platform needs are set — verification then refuses to pass. */
export const hasRecaptchaConfig =
  recaptchaSiteKey.length > 0 && (verifiesOnOwnOrigin || recaptchaBaseUrl.length > 0);

if (__DEV__ && !hasRecaptchaConfig) {
  const missing = [
    !recaptchaSiteKey && 'EXPO_PUBLIC_RECAPTCHA_SITE_KEY',
    !recaptchaBaseUrl && 'EXPO_PUBLIC_RECAPTCHA_VERIFY_URL (an absolute URL)',
  ].filter(Boolean);
  console.warn(
    `[reCAPTCHA] Verification is unavailable — set ${missing.join(' and ')} in .env, then restart Expo. ` +
      'Locally, use http://localhost:3009/api/verify-recaptcha (served by the Expo dev server).',
  );
}
