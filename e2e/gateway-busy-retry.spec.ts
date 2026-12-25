import { expect, type Page, type Request, test } from '@playwright/test';

import { ACTION_CODES, type ActionCode } from '../src/constants/actionCodes';
import { CHANGE_PASSWORD_MESSAGES, COMMON_MESSAGES } from '../src/constants/messages';
import { sandboxClientIpLookup } from './support/clientIp';
import { testCredentials } from './support/credentials';
import { blockGatewayWrites } from './support/gateway';
import { fillLoginForm } from './support/login';

/**
 * The gateway's request log refuses a call that arrives together with another
 * one (`logUserActivity/: ORA-00001`, docs/XYZ_INTEGRATION_GUIDE.md §10). A
 * read is sent again; a write is not, and the screen shows the busy copy
 * rather than the Oracle text. The refusal is simulated here, so no write
 * reaches the gateway.
 */

/** The gateway's answer to a collided request, double-encoded like every real body. */
const COLLISION_BODY = JSON.stringify(
  JSON.stringify({
    JHeader: {
      ActionCode: '1',
      Message:
        'logUserActivity/: ORA-00001: unique constraint (WEBUSERTWO.PK_XYZ_USER_ACTIVITY_LOG) violated',
      SysVersion: '1.0.0',
    },
  }),
);

test.beforeEach(async ({ page }) => {
  await sandboxClientIpLookup(page);
});

test('sends a read again after the gateway log refuses it', async ({ page }) => {
  const profileRequests = countRequests(page, ACTION_CODES.LOAD_PROFILE);
  await answerWithCollision(page, ACTION_CODES.LOAD_PROFILE, 1);

  await page.goto('/login');
  await fillLoginForm(page);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/$/);

  // The greeting needs the profile, which only the second request returned.
  await expect(page.getByText(/^Welcome back, \S/)).toBeVisible();
  // At least one resend; more when other clients' requests collide too.
  expect(profileRequests()).toBeGreaterThanOrEqual(2);
});

test('does not resend a write the gateway log refused, and shows the busy copy', async ({ page }) => {
  await page.goto('/login');
  await fillLoginForm(page);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/$/);

  const passwordRequests = countRequests(page, ACTION_CODES.CHANGE_PASSWORD);
  await blockGatewayWrites(page);
  // Registered last, so it answers before the write block: every attempt collides.
  await answerWithCollision(page, ACTION_CODES.CHANGE_PASSWORD, Infinity);

  await page.goto('/change-password');
  await page.getByPlaceholder(CHANGE_PASSWORD_MESSAGES.OLD_PASSWORD_PLACEHOLDER).fill(testCredentials().password);
  await page.getByPlaceholder(CHANGE_PASSWORD_MESSAGES.NEW_PASSWORD_PLACEHOLDER).fill('e2eBusy1');
  await page.getByPlaceholder(CHANGE_PASSWORD_MESSAGES.CONFIRM_PASSWORD_PLACEHOLDER).fill('e2eBusy1');
  await page.getByRole('button', { name: CHANGE_PASSWORD_MESSAGES.SUBMIT }).click();

  await expect(page.getByText(COMMON_MESSAGES.SERVICE_BUSY)).toBeVisible();
  await expect(page.getByText(/ORA-/)).toHaveCount(0);
  // Longer than the whole retry back-off, so a resend would have gone out.
  await page.waitForTimeout(2_500);
  expect(passwordRequests()).toBe(1);
});

function actionCodeOf(request: Request): string | undefined {
  if (request.method() !== 'POST') return undefined;
  try {
    return (request.postDataJSON() as { ActionCode?: string } | null)?.ActionCode;
  } catch {
    return undefined;
  }
}

/** Counts the app's requests for `actionCode` from now on. */
function countRequests(page: Page, actionCode: ActionCode): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (actionCodeOf(request) === actionCode) count += 1;
  });
  return () => count;
}

/** Answers the first `times` requests for `actionCode` with the log collision; the rest go on. */
async function answerWithCollision(page: Page, actionCode: ActionCode, times: number): Promise<void> {
  let answered = 0;
  await page.route('**/*', async (route) => {
    if (actionCodeOf(route.request()) === actionCode && answered < times) {
      answered += 1;
      await route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body: COLLISION_BODY });
    } else {
      await route.fallback();
    }
  });
}
