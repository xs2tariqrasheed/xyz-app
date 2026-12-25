/**
 * POST /api/verify-recaptcha — a Vercel serverless function (Node runtime).
 *
 * Checks a Google reCAPTCHA v3 token against Google's `siteverify` endpoint
 * with the secret key, which only this server holds. The app sends
 * `{ token, action }` when the user submits login, password reset or
 * registration, and gets back `{ success, errorCodes }`.
 *
 * A token passes only when Google accepts it, it was made for the same
 * action, its score reaches RECAPTCHA_MIN_SCORE, and (if a list is set) it was
 * made on an allowed hostname.
 *
 * Server-only environment (Vercel project settings, or `.env` for
 * `vercel dev`) — never prefixed `EXPO_PUBLIC_`, so it never reaches the app:
 *
 *     RECAPTCHA_SECRET_KEY=6L...
 *     RECAPTCHA_ALLOWED_HOSTNAMES=example.com,localhost   (optional)
 *     RECAPTCHA_MIN_SCORE=0.5                             (optional)
 *
 * A token is valid for two minutes and can be verified once.
 */

const SITEVERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const GOOGLE_TIMEOUT_MS = 10_000;

/** Google's recommended starting threshold. */
const DEFAULT_MIN_SCORE = 0.5;

/** Must match RECAPTCHA_ACTIONS in src/config/recaptcha.ts. */
const ALLOWED_ACTIONS: readonly string[] = ['login', 'forgot_password', 'register'];

type SiteverifyReply = {
  success?: unknown;
  score?: unknown;
  action?: unknown;
  hostname?: unknown;
  'error-codes'?: unknown;
};

type VerifyResult = { success: boolean; errorCodes: string[] };

/** Web dev (localhost) calls the deployed function cross-origin. */
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function reply(status: number, body: VerifyResult): Response {
  return Response.json(body, { status, headers: { ...CORS_HEADERS, 'Cache-Control': 'no-store' } });
}

function allowedHostnames(): string[] {
  return (process.env.RECAPTCHA_ALLOWED_HOSTNAMES ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

/** RECAPTCHA_MIN_SCORE when it is a number from 0 to 1, else the default. */
function minScore(): number {
  const raw = process.env.RECAPTCHA_MIN_SCORE?.trim();
  if (!raw) return DEFAULT_MIN_SCORE;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : DEFAULT_MIN_SCORE;
}

async function readBody(request: Request): Promise<{ token: string; action: string } | null> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== 'object' || body === null) return null;
    const { token, action } = body as { token?: unknown; action?: unknown };
    if (typeof token !== 'string' || !token.trim()) return null;
    if (typeof action !== 'string' || !ALLOWED_ACTIONS.includes(action)) return null;
    return { token: token.trim(), action };
  } catch {
    return null;
  }
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
  if (!secret) return reply(500, { success: false, errorCodes: ['missing-input-secret'] });

  const input = await readBody(request);
  if (!input) return reply(400, { success: false, errorCodes: ['bad-request'] });

  const params = new URLSearchParams({ secret, response: input.token });
  const remoteIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (remoteIp) params.set('remoteip', remoteIp);

  let google: SiteverifyReply;
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
      signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
    });
    if (!response.ok) return reply(502, { success: false, errorCodes: ['siteverify-unavailable'] });
    google = (await response.json()) as SiteverifyReply;
  } catch {
    return reply(502, { success: false, errorCodes: ['siteverify-unavailable'] });
  }

  const errorCodes = Array.isArray(google['error-codes'])
    ? google['error-codes'].filter((code): code is string => typeof code === 'string')
    : [];

  // Anything short of an explicit `true` from Google is a failure.
  if (google.success !== true) return reply(200, { success: false, errorCodes });

  // A token made for another form (or a v2 token, which has no action) does not count.
  if (google.action !== input.action) return reply(200, { success: false, errorCodes: ['action-mismatch'] });

  if (typeof google.score !== 'number' || google.score < minScore()) {
    return reply(200, { success: false, errorCodes: ['low-score'] });
  }

  const hosts = allowedHostnames();
  const hostname = typeof google.hostname === 'string' ? google.hostname.toLowerCase() : '';
  if (hosts.length > 0 && !hosts.includes(hostname)) {
    return reply(200, { success: false, errorCodes: ['hostname-not-allowed'] });
  }

  return reply(200, { success: true, errorCodes: [] });
}
