/**
 * F04 render scenarios: mounts the real apps/web route tree
 * (`AppRoutes` inside `MemoryRouter`) with React 19 + jsdom, a controlled
 * `fetch` mock and a controlled clock.
 *
 * Derived from the feature card (REQ-F04-5, REQ-F04-8, REQ-F04-10,
 * AC-F04-1..AC-F04-8, AC-F04-10, AC-F04-12) and the plan's health client
 * contract:
 *   pending -> `Checking API…`
 *   ok      -> `API: ok` + service as React text
 *   error   -> `API: unreachable (<reason>)` with reason in the four codes
 *   unmount -> request aborted, timer cleared, no console output
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../../apps/web/src/App';
import { installClock } from './clock.mjs';

const setImmediateReal = globalThis.setImmediate;
const flush = () => new Promise((resolve) => setImmediateReal(resolve));

const OK_BODY = '{"status":"ok","service":"coach-api"}';

/** Home page scenarios, one render each. */
const HOME_SCENARIOS = [
  { name: 'ok', fetch: { kind: 'resolve', status: 200, body: OK_BODY } },
  {
    name: 'ok-empty-service',
    fetch: { kind: 'resolve', status: 200, body: '{"status":"ok","service":""}' },
  },
  {
    name: 'bad-status-500',
    fetch: {
      kind: 'resolve',
      status: 500,
      body: '{"error":"SENTINEL_RESPONSE_BODY"}',
    },
  },
  {
    name: 'bad-status-503',
    fetch: { kind: 'resolve', status: 503, body: 'SENTINEL_SERVICE_UNAVAILABLE' },
  },
  {
    name: 'invalid-response-missing-service',
    fetch: { kind: 'resolve', status: 200, body: '{"status":"ok"}' },
  },
  {
    name: 'invalid-response-extra-field',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: '{"status":"ok","service":"coach-api","timestamp":"2026-01-01T00:00:00Z"}',
    },
  },
  {
    name: 'invalid-response-non-json',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: '<!doctype html><html><body>SENTINEL_HTML_BODY</body></html>',
      jsonThrows: true,
    },
  },
  {
    name: 'network',
    fetch: { kind: 'reject', errorMessage: 'SENTINEL_ERROR_MESSAGE' },
  },
  { name: 'pending', fetch: { kind: 'pending' } },
  { name: 'timeout', fetch: { kind: 'pending' }, drive: 'fire-timeout' },
  {
    name: 'xss-script',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: JSON.stringify({ status: 'ok', service: '<script>alert(1)</script>' }),
    },
  },
  {
    name: 'xss-img',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: JSON.stringify({ status: 'ok', service: '<img src=x onerror=alert(1)>' }),
    },
  },
  {
    name: 'xss-attr-breakout',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: JSON.stringify({
        status: 'ok',
        service: '" onmouseover="alert(1)" data-x="',
      }),
    },
  },
  {
    name: 'control-chars',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: JSON.stringify({ status: 'ok', service: 'coach\u0000-api\u001b[31m\u0007' }),
    },
  },
  {
    name: 'oversized-service',
    fetch: {
      kind: 'resolve',
      status: 200,
      body: JSON.stringify({ status: 'ok', service: 'a'.repeat(20_000) }),
    },
  },
];

/** Paths for the REQ-F04-10 nav active-state matrix. */
const NAV_PATHS = [
  '/',
  '/plan',
  '/trends',
  '/advice',
  '/strength',
  '/fitness',
  '/settings',
  '/reviews',
  '/onboarding',
  '/activity/01J000000000000000000000A1',
  '/plan/',
  '/trends/',
  '/reviews/',
  '/settings/',
  '/PLAN',
  '/PLAN/',
  '/Trends',
  '/Reviews',
  '/nope',
  '/nope/deeper',
  '/plan/extra',
  '/plan/deep/nested',
  '/reviews/extra',
  '/settings/a/b',
];

function buildResponse({ status = 200, body = '', jsonThrows = false }) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    headers: { get: () => null, has: () => false },
    async text() {
      return body;
    },
    async json() {
      if (jsonThrows) throw new SyntaxError('Unexpected token < in JSON at position 0');
      return JSON.parse(body);
    },
  };
}

function abortError() {
  return Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
}

function makeFetch(spec, networkCalls) {
  const calls = [];
  const mock = (url, init = {}) => {
    const record = {
      url: String(url),
      method: init?.method ?? null,
      hasBody: init?.body !== undefined && init?.body !== null,
      body: init?.body == null ? null : String(init.body).slice(0, 120),
      headers: init?.headers ? Object.keys(init.headers) : null,
      credentials: init?.credentials ?? null,
      signal: init?.signal ?? null,
    };
    calls.push(record);
    networkCalls.push(`fetch:${record.url}`);
    if (spec.kind === 'resolve') {
      return Promise.resolve(buildResponse(spec));
    }
    if (spec.kind === 'reject') {
      return Promise.reject(new TypeError(spec.errorMessage ?? 'SENTINEL_FETCH_ERROR'));
    }
    return new Promise((_resolve, reject) => {
      const { signal } = record;
      if (!signal) return;
      const fail = () => reject(abortError());
      if (signal.aborted) {
        fail();
        return;
      }
      signal.addEventListener('abort', fail, { once: true });
    });
  };
  return { mock, calls };
}

function textOf(element) {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function collect(container) {
  const all = (selector) => Array.from(container.querySelectorAll(selector));
  const handlerAttributes = [];
  const inlineWidths = [];
  for (const element of all('*')) {
    for (const attribute of Array.from(element.attributes)) {
      if (/^on/i.test(attribute.name)) {
        handlerAttributes.push(`${element.tagName}:${attribute.name}`);
      }
    }
    const style = element.getAttribute('style') ?? '';
    for (const match of style.matchAll(/width\s*:\s*([\d.]+)px/gi)) {
      inlineWidths.push(Number(match[1]));
    }
  }
  return {
    h1: all('h1').map(textOf),
    mainCount: all('main').length,
    mainText: all('main').map(textOf).join(' | '),
    mainHtml: all('main')
      .map((element) => element.innerHTML)
      .join(''),
    navLinks: all('nav a').map((element) => ({
      text: textOf(element),
      href: element.getAttribute('href'),
      ariaCurrent: element.getAttribute('aria-current'),
      className: element.getAttribute('class') ?? '',
      inMain: element.closest('main') !== null,
    })),
    mainTexts: all('main').flatMap((element) =>
      Array.from(element.children).map((child) => textOf(child)),
    ),
    dangerousElements: {
      script: all('script').length,
      iframe: all('iframe').length,
      object: all('object').length,
      embed: all('embed').length,
      img: all('img').length,
    },
    handlerAttributes,
    inlineWidths,
  };
}

export async function runHomeScenarios({ window, document }) {
  const consoleCalls = [];
  const unhandled = [];
  const networkCalls = [];
  const storageCalls = [];

  const onProblem = (value) => unhandled.push(String(value?.message ?? value));
  process.on('unhandledRejection', onProblem);
  process.on('uncaughtException', onProblem);

  const originalConsole = {};
  for (const level of ['error', 'warn', 'log', 'info', 'debug', 'trace']) {
    originalConsole[level] = globalThis.console[level];
    globalThis.console[level] = (...args) => {
      consoleCalls.push(`${level}:${args.map((value) => String(value)).join(' ')}`);
    };
  }

  // Privacy spies: any other network or storage attempt is recorded.
  for (const key of ['XMLHttpRequest', 'WebSocket', 'EventSource']) {
    if (typeof window[key] === 'function') {
      window[key] = function RecordingCtor(...args) {
        networkCalls.push(`${key}:${String(args[0])}`);
        throw new Error(`unexpected ${key}`);
      };
    }
  }
  for (const key of ['localStorage', 'sessionStorage']) {
    let storage;
    try {
      storage = window[key];
    } catch {
      storage = undefined;
    }
    if (!storage) continue;
    for (const method of ['setItem', 'getItem', 'removeItem', 'clear', 'key']) {
      const original = storage[method];
      if (typeof original !== 'function') continue;
      storage[method] = (...args) => {
        storageCalls.push(`${key}.${method}:${String(args[0])}`);
        return original.apply(storage, args);
      };
    }
  }

  const report = {
    home: {},
    nav: {},
    consoleCalls,
    unhandled,
    privacy: { networkCalls, storageCalls },
  };

  const originalFetch = globalThis.fetch;

  async function render({ path, fetchSpec, kind }) {
    const clock = installClock({ minDelay: 1000 });
    const { mock, calls } = makeFetch(
      fetchSpec ?? { kind: 'resolve', status: 200, body: OK_BODY },
      networkCalls,
    );
    globalThis.fetch = mock;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const consoleStart = consoleCalls.length;
    const unhandledStart = unhandled.length;
    const record = {};

    try {
      await act(async () => {
        root.render(
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>,
        );
      });
      record.pending = collect(container);

      if (kind === 'fire-timeout') {
        await act(async () => {
          clock.fireAll();
          await flush();
        });
      } else if (kind === 'unmount-pending') {
        // snapshots below are taken after the unmount
      } else {
        await act(async () => {
          await flush();
        });
        await act(async () => {
          await flush();
        });
      }

      record.settled = collect(container);

      await act(async () => {
        root.unmount();
      });
      await flush();

      record.fetchCalls = calls.map((call) => ({
        url: call.url,
        method: call.method,
        hasBody: call.hasBody,
        body: call.body,
        headers: call.headers,
        credentials: call.credentials,
        signalPresent: Boolean(call.signal),
        signalAborted: call.signal ? Boolean(call.signal.aborted) : null,
      }));
      record.timers = clock.summary();
      record.consoleCalls = consoleCalls.slice(consoleStart);
      record.unhandled = unhandled.slice(unhandledStart);
    } finally {
      container.remove();
      globalThis.fetch = originalFetch;
      clock.restore();
    }
    return record;
  }

  try {
    for (const scenario of HOME_SCENARIOS) {
      report.home[scenario.name] = await render({
        path: '/',
        fetchSpec: scenario.fetch,
        kind: scenario.drive ?? (scenario.fetch.kind === 'pending' ? 'unmount-pending' : 'settle'),
      });
    }

    for (const routePath of NAV_PATHS) {
      report.nav[routePath] = await render({ path: routePath, kind: 'settle' });
    }

    await flush();
    await flush();
  } finally {
    for (const level of Object.keys(originalConsole)) {
      globalThis.console[level] = originalConsole[level];
    }
    process.off('unhandledRejection', onProblem);
    process.off('uncaughtException', onProblem);
  }

  return report;
}
