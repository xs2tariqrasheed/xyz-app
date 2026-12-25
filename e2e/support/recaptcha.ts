import type { Page } from '@playwright/test';

/**
 * reCAPTCHA v3 runs without any UI: each submit asks Google's script for a
 * token and the app has the verify server check it. Runs never reach Google:
 * the script is replaced by a stub that hands out a fixed token, and the verify
 * call is answered here, so a run needs no deployed `api/verify-recaptcha`.
 *
 * Call it before `page.goto` so the stub replaces the script on load. Called
 * again later, the newest answer wins (Playwright matches the latest route).
 */
const SCRIPT_PATTERN = 'https://www.google.com/recaptcha/api.js*';

const STUB_SCRIPT = `window.grecaptcha = {
  ready: function (callback) { callback(); },
  execute: function () { return Promise.resolve('e2e-recaptcha-token'); }
};`;

export async function mockRecaptcha(page: Page, { pass = true }: { pass?: boolean } = {}): Promise<void> {
  const verifyUrl = process.env.EXPO_PUBLIC_RECAPTCHA_VERIFY_URL;
  if (!verifyUrl) throw new Error('Set EXPO_PUBLIC_RECAPTCHA_VERIFY_URL in e2e/e2e.local.env');

  await page.route(SCRIPT_PATTERN, (route) =>
    route.fulfill({ contentType: 'application/javascript', body: STUB_SCRIPT }),
  );
  await page.route(verifyUrl, (route) =>
    route.fulfill({ json: pass ? { success: true, errorCodes: [] } : { success: false, errorCodes: ['low-score'] } }),
  );
}
