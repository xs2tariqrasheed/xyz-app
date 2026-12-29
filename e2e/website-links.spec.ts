import { type BrowserContext, expect, test } from '@playwright/test';

/**
 * Marketing-site links open at their own address: in the same tab, or in a new
 * one from a form that leaving would clear. The site itself is stubbed.
 */
const websiteUrl = process.env.EXPO_PUBLIC_WEBSITE_URL;

test.skip(!websiteUrl, 'EXPO_PUBLIC_WEBSITE_URL is not set');

const privacyUrl = () => new URL('privacy-policy/', websiteUrl).toString();

async function stubWebsite(context: BrowserContext) {
  await context.route(`${new URL(websiteUrl ?? '').origin}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Marketing site</h1>' }),
  );
}

test('a footer link changes the tab to the website, and Back returns to the app', async ({ page, context }) => {
  await stubWebsite(context);
  await page.goto('/login');

  // The first one belongs to Google's reCAPTCHA notice.
  await page.getByRole('link', { name: 'Privacy Policy', exact: true }).last().click();
  await expect(page).toHaveURL(privacyUrl());
  await expect(page.getByRole('heading', { name: 'Marketing site' })).toBeVisible();
  expect(context.pages()).toHaveLength(1);

  await page.goBack();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Email Address')).toBeVisible();
});

test('from registration the website opens in a new tab and the form keeps its values', async ({ page, context }) => {
  await stubWebsite(context);
  await page.goto('/register');

  const field = page.getByRole('textbox').first();
  await field.fill('Taylor');

  const popup = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Privacy Policy', exact: true }).last().click();
  await expect(await popup).toHaveURL(privacyUrl());

  await expect(page).toHaveURL(/\/register$/);
  await expect(field).toHaveValue('Taylor');
});
