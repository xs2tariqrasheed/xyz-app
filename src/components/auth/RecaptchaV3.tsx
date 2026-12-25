import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { RecaptchaNotice } from '@/components/auth/RecaptchaNotice';
import { hasRecaptchaConfig, recaptchaBaseUrl, recaptchaSiteKey, type RecaptchaAction } from '@/config/recaptcha';
import { RecaptchaError, verifyRecaptcha } from '@/services/recaptcha';

export type RecaptchaV3Handle = {
  /** Gets a token for `action` and has the server check it; throws `RecaptchaError` unless it passes. */
  verify: (action: RecaptchaAction) => Promise<void>;
};

export type RecaptchaV3Props = { ref?: Ref<RecaptchaV3Handle> };

const TOKEN_TIMEOUT_MS = 15_000;

type PageMessage = { type: 'token'; id: number; token: string } | { type: 'error'; id: number };

type Pending = {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

function parseMessage(data: string): PageMessage | null {
  try {
    const message: unknown = JSON.parse(data);
    if (typeof message !== 'object' || message === null) return null;
    const { type, id, token } = message as { type?: unknown; id?: unknown; token?: unknown };
    if (typeof id !== 'number') return null;
    if (type === 'token') return typeof token === 'string' && token ? { type, id, token } : null;
    if (type === 'error') return { type, id };
    return null;
  } catch {
    return null;
  }
}

/**
 * The page the hidden webview loads under `recaptchaBaseUrl` (a host listed for
 * the key). `xyzExecute(id, action)` queues until the script is ready, then
 * posts back a token or an error for that id.
 */
function pageHtml(): string {
  const key = JSON.stringify(recaptchaSiteKey);
  return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>
  var state = 'loading', queue = [];
  function post(message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
  function xyzExecute(id, action) {
    if (state === 'failed') { post({ type: 'error', id: id }); return; }
    if (state !== 'ready') { queue.push([id, action]); return; }
    grecaptcha.execute(${key}, { action: action }).then(
      function (token) { post({ type: 'token', id: id, token: token }); },
      function () { post({ type: 'error', id: id }); }
    );
  }
  function flush() { var waiting = queue; queue = []; waiting.forEach(function (a) { xyzExecute(a[0], a[1]); }); }
  function onScriptLoad() { grecaptcha.ready(function () { state = 'ready'; flush(); }); }
  function onScriptError() { state = 'failed'; flush(); }
</script>
<script src="https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(recaptchaSiteKey)}" async defer
  onload="onScriptLoad()" onerror="onScriptError()"></script>
</head>
<body></body>
</html>`;
}

/**
 * reCAPTCHA v3 on iOS and Android. Google's script is web-only, so it runs in
 * a 1×1 invisible webview; `verify` asks it for a token, then has the server
 * check that token. The browser build runs the script in the page
 * (`RecaptchaV3.web.tsx`).
 */
export function RecaptchaV3({ ref }: RecaptchaV3Props) {
  const webView = useRef<WebView>(null);
  const pending = useRef(new Map<number, Pending>());
  const nextId = useRef(0);
  /** Injections wait until the page has loaded — before that they would be lost. */
  const pageLoaded = useRef(false);
  const waiting = useRef<string[]>([]);

  useEffect(() => {
    const requests = pending.current;
    return () => {
      for (const request of requests.values()) {
        clearTimeout(request.timer);
        request.reject(new RecaptchaError('network'));
      }
      requests.clear();
    };
  }, []);

  const inject = (script: string) => {
    if (pageLoaded.current) webView.current?.injectJavaScript(script);
    else waiting.current.push(script);
  };

  const settle = (id: number, outcome: { token: string } | { error: Error }) => {
    const request = pending.current.get(id);
    if (!request) return;
    pending.current.delete(id);
    clearTimeout(request.timer);
    if ('token' in outcome) request.resolve(outcome.token);
    else request.reject(outcome.error);
  };

  const getToken = (action: RecaptchaAction) =>
    new Promise<string>((resolve, reject) => {
      const id = ++nextId.current;
      const timer = setTimeout(() => settle(id, { error: new RecaptchaError('network') }), TOKEN_TIMEOUT_MS);
      pending.current.set(id, { resolve, reject, timer });
      inject(`xyzExecute(${id}, ${JSON.stringify(action)}); true;`);
    });

  useImperativeHandle(ref, () => ({
    verify: (action: RecaptchaAction) => {
      if (!hasRecaptchaConfig) return Promise.reject(new RecaptchaError('unavailable'));
      return verifyRecaptcha(() => getToken(action), action);
    },
  }));

  const onMessage = (event: WebViewMessageEvent) => {
    const message = parseMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'token') {
      settle(message.id, { token: message.token });
      return;
    }
    settle(message.id, { error: new RecaptchaError('network') });
    // The script may have failed to load; a fresh page gives the next submit another go.
    pageLoaded.current = false;
    webView.current?.reload();
  };

  const onLoadEnd = () => {
    pageLoaded.current = true;
    const scripts = waiting.current;
    waiting.current = [];
    for (const script of scripts) webView.current?.injectJavaScript(script);
  };

  return (
    <View>
      <RecaptchaNotice />
      {hasRecaptchaConfig ? (
        <View pointerEvents="none" style={styles.hidden} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <WebView
            ref={webView}
            source={{ html: pageHtml(), baseUrl: recaptchaBaseUrl }}
            originWhitelist={['*']}
            javaScriptEnabled
            onMessage={onMessage}
            onLoadEnd={onLoadEnd}
            setSupportMultipleWindows={false}
            // Only the page itself and Google's frames load; nothing navigates away.
            onShouldStartLoadWithRequest={(request) =>
              !request.isTopFrame || request.url === 'about:blank' || request.url.startsWith(recaptchaBaseUrl)
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
});
