/**
 * Loads Google's reCAPTCHA v3 script once per page, for the web build only
 * (`RecaptchaV3.web.tsx`), and gets tokens from it. Native code never imports
 * this file — iOS and Android run the script in a hidden webview.
 */

const SCRIPT_URL = 'https://www.google.com/recaptcha/api.js';
const TOKEN_TIMEOUT_MS = 15_000;

/**
 * Google allows hiding the floating badge only when the page shows its notice
 * instead (`RecaptchaNotice`), and only with `visibility: hidden` — not
 * `display: none`, which stops the script working.
 */
const HIDE_BADGE_CSS = '.grecaptcha-badge { visibility: hidden !important; }';

type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

type RecaptchaWindow = Window & { grecaptcha?: Partial<Grecaptcha> };

let loading: Promise<Grecaptcha> | null = null;

const loaded = (api: Partial<Grecaptcha> | undefined): api is Grecaptcha =>
  typeof api?.ready === 'function' && typeof api.execute === 'function';

function hideBadge() {
  const style = document.createElement('style');
  style.textContent = HIDE_BADGE_CSS;
  document.head.appendChild(style);
}

/** Adds the script (once) and resolves when `grecaptcha` is ready to execute. */
export function loadRecaptcha(siteKey: string): Promise<Grecaptcha> {
  if (loading) return loading;

  const attempt = new Promise<Grecaptcha>((resolve, reject) => {
    const host = window as RecaptchaWindow;
    // api.js defines `ready` first and `execute` only once the rest of
    // Google's code has loaded, so wait on `ready` before checking `execute`.
    const whenReady = () => {
      const ready = host.grecaptcha?.ready;
      if (typeof ready !== 'function') {
        reject(new Error('reCAPTCHA loaded without grecaptcha.ready'));
        return;
      }
      ready(() => {
        const api = host.grecaptcha;
        if (loaded(api)) resolve(api);
        else reject(new Error('reCAPTCHA is ready without grecaptcha.execute'));
      });
    };
    if (typeof host.grecaptcha?.ready === 'function') {
      whenReady();
      return;
    }

    hideBadge();
    const script = document.createElement('script');
    script.src = `${SCRIPT_URL}?${new URLSearchParams({ render: siteKey })}`;
    script.async = true;
    script.defer = true;
    script.onload = whenReady;
    script.onerror = () => {
      script.remove();
      reject(new Error('reCAPTCHA script could not be loaded'));
    };
    document.head.appendChild(script);
  });

  // A failed load is not kept, so the next submit tries again.
  loading = attempt.catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** A fresh token for `action`. Tokens last two minutes, so get one per submit. */
export async function executeRecaptcha(siteKey: string, action: string): Promise<string> {
  const grecaptcha = await loadRecaptcha(siteKey);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('reCAPTCHA timed out')), TOKEN_TIMEOUT_MS);
  });
  try {
    const token = await Promise.race([grecaptcha.execute(siteKey, { action }), timeout]);
    if (typeof token !== 'string' || !token) throw new Error('reCAPTCHA returned no token');
    return token;
  } finally {
    clearTimeout(timer);
  }
}
