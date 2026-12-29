import { expect, type Page, type Request, test } from '@playwright/test';

import { ACTION_CODES, type ActionCode } from '../src/constants/actionCodes';
import { sandboxClientIpLookup } from './support/clientIp';
import { blockGatewayWrites, isWriteCode } from './support/gateway';
import { fillLoginForm } from './support/login';

/**
 * Does the gateway's request log still refuse calls that arrive together
 * (`logUserActivity/: ORA-00001`, docs/XYZ_INTEGRATION_GUIDE.md §10; ticket
 * XQ-1)? Every page and action code the ticket lists, against the real
 * gateway, reads only. The app retries a collision, so the raw answers are
 * checked as well as the screen.
 */

const LOADS = 6;
const BURSTS = 5;

/** Page → the reads the ticket saw failing on it. */
const PAGES: { path: string; codes: ActionCode[] }[] = [
  { path: '/profile', codes: [ACTION_CODES.LOAD_PROFILE] },
  { path: '/preferences', codes: [ACTION_CODES.LOAD_PROFILE] },
  { path: '/contacts', codes: [ACTION_CODES.LOAD_PROFILE, ACTION_CODES.USER_ADDRESSES] },
  { path: '/receipts', codes: [ACTION_CODES.LOAD_PROFILE, ACTION_CODES.USER_ADDRESSES] },
  { path: '/addresses', codes: [ACTION_CODES.USER_ADDRESSES] },
  { path: '/rides', codes: [ACTION_CODES.USER_ADDRESSES, ACTION_CODES.UPDATABLE_ORDERS] },
  {
    path: '/reservation',
    codes: [
      ACTION_CODES.LOAD_PROFILE,
      ACTION_CODES.VEHICLE_TYPE,
      ACTION_CODES.PROFILE_WHO_GRANTED_ACCESS,
      ACTION_CODES.ACCOUNT_VIP_NUM,
      ACTION_CODES.PROFILE_COLUMN_VALUES_BY_TYPE,
    ],
  },
];

type Answer = { code: string; envelope: unknown; oracleError: string | null };

test.describe.configure({ mode: 'parallel' });

test.beforeEach(async ({ page }) => {
  await sandboxClientIpLookup(page);
  await blockGatewayWrites(page);
});

for (const { path, codes } of PAGES) {
  test(`${path} loads every time, with no database error`, async ({ page }) => {
    const { answers, gatewaySettled } = watchGateway(page);
    await signIn(page);
    await gatewaySettled();
    answers.length = 0;

    for (let load = 0; load < LOADS; load += 1) {
      await page.goto(path);
      await gatewaySettled();
      await expect(page.getByText(/ORA-\d+|could ?n[o']t (be )?load|service is busy/i)).toHaveCount(0);
    }

    console.log(`${path}: ${summarise(answers)}`);
    for (const code of codes) {
      expect(answers.filter((answer) => answer.code === code).length, `${code} answers`).toBeGreaterThanOrEqual(LOADS);
    }
    expect(answers.filter((answer) => answer.oracleError)).toEqual([]);
  });
}

test('the same reads sent at the same moment do not collide', async ({ page }) => {
  const { answers: recorded, gatewaySettled } = watchGateway(page);
  await signIn(page);
  await gatewaySettled();
  for (const path of ['/reservation', '/rides']) {
    await page.goto(path);
    await gatewaySettled();
  }
  // One request of each code the ticket lists, exactly as the app sent it.
  const envelopes = [...new Set(PAGES.flatMap(({ codes }) => codes))].map((code) => {
    const sent = recorded.find((answer) => answer.code === code);
    expect(sent, `${code} was sent`).toBeDefined();
    return { code, envelope: sent?.envelope };
  });

  const answers: Answer[] = [];
  for (let burst = 0; burst < BURSTS; burst += 1) {
    answers.push(
      ...(await Promise.all(
        envelopes.map(async ({ code, envelope }) => {
          const response = await fetch(process.env.EXPO_PUBLIC_DBAPI_URL ?? '', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(envelope),
          });
          expect(response.status, code).toBe(200);
          return { code, envelope, oracleError: oracleErrorIn(await response.text()) };
        }),
      )),
    );
  }

  console.log(`${envelopes.length} at once, ${BURSTS} times: ${summarise(answers)}`);
  expect(answers.filter((answer) => answer.oracleError).map(({ code, oracleError }) => ({ code, oracleError }))).toEqual([]);
});

async function signIn(page: Page): Promise<void> {
  await page.goto('/login');
  await fillLoginForm(page);
  await page.getByRole('button', { name: 'Log In' }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** No gateway call for this long means the page has loaded what it needs (longer than a retry's back-off step). */
const QUIET_MS = 1_500;

/**
 * Records every gateway read the page gets an answer to, retried ones
 * included. `gatewaySettled` waits until the page's gateway calls are done;
 * `networkidle` never comes on pages that keep a map connection open.
 */
function watchGateway(page: Page): { answers: Answer[]; gatewaySettled: () => Promise<void> } {
  const answers: Answer[] = [];
  const open = new Set<Request>();
  let lastActivity = Date.now();
  const isGateway = (request: Request) =>
    request.method() === 'POST' && request.url() === process.env.EXPO_PUBLIC_DBAPI_URL;
  const close = (request: Request) => {
    if (open.delete(request)) lastActivity = Date.now();
  };

  page.on('request', (request) => {
    if (!isGateway(request)) return;
    open.add(request);
    lastActivity = Date.now();
  });
  page.on('requestfailed', close);
  page.on('response', async (response) => {
    const request = response.request();
    if (!isGateway(request)) return;
    const envelope = request.postDataJSON() as { ActionCode: string };
    // A body is gone once the page has moved on; that answer was not used either.
    const body = await response.text().catch(() => null);
    if (body !== null && !isWriteCode(envelope.ActionCode)) {
      answers.push({ code: envelope.ActionCode, envelope, oracleError: oracleErrorIn(body) });
    }
    close(request);
  });

  const gatewaySettled = async () => {
    lastActivity = Date.now();
    await expect
      .poll(() => open.size === 0 && Date.now() - lastActivity >= QUIET_MS, { timeout: 30_000, intervals: [100] })
      .toBe(true);
  };
  return { answers, gatewaySettled };
}

function oracleErrorIn(body: string): string | null {
  return /(?:logUserActivity\/: )?ORA-\d+[^"\\]*/.exec(body)?.[0] ?? null;
}

/** `CODE failed/total` per action code. */
function summarise(answers: Answer[]): string {
  return [...new Set(answers.map(({ code }) => code))]
    .map((code) => {
      const own = answers.filter((answer) => answer.code === code);
      return `${code} ${own.filter((answer) => answer.oracleError).length}/${own.length}`;
    })
    .join(', ');
}
