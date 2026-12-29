import { expect, type Page, test } from '@playwright/test';

import { ACTION_CODES } from '../src/constants/actionCodes';
import { COMMON_MESSAGES, RIDES_MESSAGES } from '../src/constants/messages';
import { sandboxClientIpLookup } from './support/clientIp';
import { blockGatewayWrites, gatewayRows, waitForGatewayAction } from './support/gateway';
import { fillLoginForm } from './support/login';

/**
 * A ride's status is the server's own word (`oecallstatusdesc`), on every
 * screen that shows it, and Modify / Cancel follow the server's flags.
 * Compared with the real gateway's answer; reads only.
 */

test.beforeEach(async ({ page }) => {
  await sandboxClientIpLookup(page);
  await blockGatewayWrites(page);
  await page.goto('/login');
  await fillLoginForm(page);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('History shows each ride with the status and actions the server sent', async ({ page }) => {
  const rides = await openHistory(page);
  expect(rides.length, 'the test login has rides in the default range').toBeGreaterThan(0);

  for (const [index, ride] of rides.entries()) {
    const text = await rideText(page, rides.map((each) => each.oreservationnumber.trim()), index);
    const label = ride.oecallstatusdesc.trim() || COMMON_MESSAGES.NOT_AVAILABLE;
    expect(text, ride.oreservationnumber).toContain(label);
    expect(/\bModify\b/.test(text), `${ride.oreservationnumber} Modify`).toBe(ride.oecanupdate.trim() === 'Y');
    expect(/\bCancel\b/.test(text), `${ride.oreservationnumber} Cancel`).toBe(ride.oecancancel.trim() === 'Y');
  }
  await expect(page.getByText(/^confirmed$/i)).toHaveCount(
    rides.filter((ride) => /^confirmed$/i.test(ride.oecallstatusdesc.trim())).length,
  );
});

test('the ride details show the same status in the pill and the Status row', async ({ page }) => {
  const [ride] = await openHistory(page);
  await page.goto(`/reservation-info?rideno=${ride.oreservationnumber.trim()}`);
  await expect(page.getByText(ride.oecallstatusdesc.trim(), { exact: true })).toHaveCount(2);
});

test('a status word the app has never seen is shown as sent', async ({ page }) => {
  const word = 'Dispatch Hold';
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST' || !request.postData()?.includes(`"${ACTION_CODES.ALL_ORDERS}"`)) {
      await route.fallback();
      return;
    }
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replaceAll('\\"Open\\"', `\\"${word}\\"`) });
  });
  const rides = await openHistory(page);
  const changed = rides.filter((ride) => ride.oecallstatusdesc.trim() === word).length;
  expect(changed).toBeGreaterThan(0);
  await expect(page.getByText(word, { exact: true })).toHaveCount(changed);
});

/** Opens History and returns its `ALL_ORDERS` rows in the order the screen lists them. */
async function openHistory(page: Page): Promise<Record<string, string>[]> {
  await page.goto('/rides');
  const answer = waitForGatewayAction(page, ACTION_CODES.ALL_ORDERS);
  await page.getByRole('tab', { name: RIDES_MESSAGES.HISTORY_TAB }).click();
  const rows = await gatewayRows(await answer);
  if (rows[0]) await expect(page.getByText(rows[0].oreservationnumber.trim(), { exact: true })).toBeVisible();
  const text = await page.locator('body').innerText();
  const at = (row: Record<string, string>) => text.indexOf(row.oreservationnumber.trim());
  return rows.filter((row) => at(row) >= 0).sort((a, b) => at(a) - at(b));
}

/** What the screen says between this ride's number and the next one's. */
async function rideText(page: Page, numbers: string[], index: number): Promise<string> {
  const text = await page.locator('body').innerText();
  const next = numbers[index + 1];
  return text.slice(text.indexOf(numbers[index]), next ? text.indexOf(next) : undefined);
}
