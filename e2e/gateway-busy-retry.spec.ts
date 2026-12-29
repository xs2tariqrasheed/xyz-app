import { expect, type Page, type Request, test } from '@playwright/test';

import { ACTION_CODES, type ActionCode } from '../src/constants/actionCodes';
import {
  ADDRESS_BOOK_MESSAGES,
  CHANGE_PASSWORD_MESSAGES,
  COMMON_MESSAGES,
  PREFERENCES_MESSAGES,
} from '../src/constants/messages';
import { sandboxClientIpLookup } from './support/clientIp';
import { testCredentials } from './support/credentials';
import { blockGatewayWrites, waitForGatewayAction } from './support/gateway';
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

/** Any other database failure of the gateway itself: raw Oracle text in the header. */
const DATABASE_ERROR_BODY = JSON.stringify(
  JSON.stringify({
    JHeader: {
      ActionCode: '1',
      Message: 'callProcedure/: ORA-01653: unable to extend table WEBUSERTWO.XYZ_USER_ACTIVITY_LOG',
      SysVersion: '1.0.0',
    },
  }),
);

/** A procedure's own database failure: `o_code` "9" with raw Oracle text. */
const PROCEDURE_ERROR_BODY = JSON.stringify(
  JSON.stringify({
    JHeader: { ActionCode: 0, Message: 'Request is parsed', SysVersion: '1.0.0' },
    JMetaData: { Headings: ['o_code', 'o_message'] },
    JData: [['9', 'ORA-01403: no data found in WEBUSERTWO.T_VIP_PROFILE']],
  }),
);

/** The screens that load saved data on opening, with the read each depends on. */
const LOADING_SCREENS = [
  { path: '/addresses', code: ACTION_CODES.USER_ADDRESSES, messages: ADDRESS_BOOK_MESSAGES },
  { path: '/preferences', code: ACTION_CODES.LOAD_PROFILE, messages: PREFERENCES_MESSAGES },
] as const;

test.beforeEach(async ({ page }) => {
  await sandboxClientIpLookup(page);
});

test('sends a read again after the gateway log refuses it', async ({ page }) => {
  const profileRequests = countRequests(page, ACTION_CODES.LOAD_PROFILE);
  await answerWith(page, ACTION_CODES.LOAD_PROFILE, COLLISION_BODY, 1);

  await signIn(page);

  // The greeting needs the profile, which only the second request returned.
  await expect(page.getByText(/^Welcome back, \S/)).toBeVisible();
  // At least one resend; more when other clients' requests collide too.
  expect(profileRequests()).toBeGreaterThanOrEqual(2);
});

test('does not resend a write the gateway log refused, and shows the busy copy', async ({ page }) => {
  await signIn(page);

  const passwordRequests = countRequests(page, ACTION_CODES.CHANGE_PASSWORD);
  await blockGatewayWrites(page);
  // Registered last, so it answers before the write block: every attempt collides.
  await answerWith(page, ACTION_CODES.CHANGE_PASSWORD, COLLISION_BODY, Infinity);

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

for (const { path, code, messages } of LOADING_SCREENS) {
  test(`${path} loads on every reload`, async ({ page }) => {
    await signIn(page);
    for (let load = 0; load < 5; load += 1) {
      const answered = waitForGatewayAction(page, code);
      await page.goto(path);
      await answered;
      await expect(page.getByRole('progressbar')).toHaveCount(0);
      await expect(page.getByText(messages.LOAD_FAILED_TITLE)).toHaveCount(0);
      await expect(page.getByText(/ORA-/)).toHaveCount(0);
    }
  });

  test(`${path} still loads when its read collides`, async ({ page }) => {
    await signIn(page);
    const requests = countRequests(page, code);
    await answerWith(page, code, COLLISION_BODY, 2);

    const answered = waitForGatewayAction(page, code);
    await page.goto(path);
    await answered;
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    await expect(page.getByText(messages.LOAD_FAILED_TITLE)).toHaveCount(0);
    expect(requests()).toBeGreaterThanOrEqual(3);
  });

  test(`${path} never shows a raw database error`, async ({ page }) => {
    await signIn(page);
    await answerWith(page, code, DATABASE_ERROR_BODY, Infinity);

    await page.goto(path);
    await expect(page.getByText(messages.LOAD_FAILED_TITLE)).toBeVisible();
    await expect(page.getByText(/ORA-|WEBUSERTWO/)).toHaveCount(0);
    await expect(page.getByText(COMMON_MESSAGES.SERVER_ERROR)).toBeVisible();
  });
}

test('login never shows a raw database error', async ({ page }) => {
  await answerWith(page, ACTION_CODES.CHECK_LOGIN_CREDENTIALS, PROCEDURE_ERROR_BODY, Infinity);
  await page.goto('/login');
  await fillLoginForm(page);
  const answered = waitForGatewayAction(page, ACTION_CODES.CHECK_LOGIN_CREDENTIALS);
  await page.getByRole('button', { name: 'Log In' }).click();
  await answered;

  await expect(page.getByText(COMMON_MESSAGES.SERVER_ERROR)).toBeVisible();
  await expect(page.getByText(/ORA-|WEBUSERTWO/)).toHaveCount(0);
});

async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  await fillLoginForm(page);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/$/);
}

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

/** Answers the first `times` requests for `actionCode` with `body`; the rest go on. */
async function answerWith(page: Page, actionCode: ActionCode, body: string, times: number): Promise<void> {
  let answered = 0;
  await page.route('**/*', async (route) => {
    if (actionCodeOf(route.request()) === actionCode && answered < times) {
      answered += 1;
      await route.fulfill({ status: 200, contentType: 'application/json; charset=utf-8', body });
    } else {
      await route.fallback();
    }
  });
}
