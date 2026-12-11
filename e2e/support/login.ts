import type { Page } from '@playwright/test';

import { testCredentials } from './credentials';
import { mockRecaptcha } from './recaptcha';

/**
 * Fills the login form with the test account; the caller presses Log In.
 * `password` replaces the account's own, to try a wrong one.
 */
export async function fillLoginForm(
  page: Page,
  { password = testCredentials().password }: { password?: string } = {},
): Promise<{ email: string }> {
  const { email } = testCredentials();

  await page.getByPlaceholder('you@example.com').fill(email);
  await page.locator('input[type="password"]').fill(password);

  // Log In runs the reCAPTCHA check first; answer it without Google.
  await mockRecaptcha(page);

  return { email };
}
