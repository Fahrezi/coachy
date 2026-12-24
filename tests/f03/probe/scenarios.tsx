/**
 * F03 render scenarios: mounts the real apps/web route tree and AppShell with
 * React 19 + react-router MemoryRouter inside jsdom, and reports structural
 * facts (headings, nav links, aria-current, main wrapper, console output,
 * network/storage attempts) for the node:test assertions.
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App, { AppRoutes } from '../../../apps/web/src/App';
import { AppShell } from '../../../apps/web/src/components/AppShell';

const ROUTE_PATHS = [
  '/',
  '/plan',
  '/activity/01J000000000000000000000A1',
  '/trends',
  '/advice',
  '/strength',
  '/fitness',
  '/settings',
  '/onboarding',
  '/reviews',
  '/nope',
  '/plan/',
  '/settings/',
  '/plan/extra',
  '/nope/deeper',
  '/PLAN',
  '/<img src=x onerror=alert(1)>',
  `/${'a'.repeat(2000)}`,
];

function textOf(element) {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function collect(container) {
  const all = (selector) => Array.from(container.querySelectorAll(selector));
  const handlerAttributes = [];
  for (const element of all('*')) {
    for (const attribute of Array.from(element.attributes)) {
      if (/^on/i.test(attribute.name)) {
        handlerAttributes.push(`${element.tagName}:${attribute.name}`);
      }
    }
  }
  return {
    h1: all('h1').map(textOf),
    headingList: all('h1,h2,h3,h4,h5,h6').map(
      (element) => `${element.tagName.toLowerCase()}:${textOf(element)}`,
    ),
    mainCount: all('main').length,
    navCount: all('nav').length,
    headerCount: all('header').length,
    headerText: all('header').map(textOf),
    navLinks: all('nav a').map((element) => ({
      text: textOf(element),
      href: element.getAttribute('href'),
      ariaCurrent: element.getAttribute('aria-current'),
      className: element.getAttribute('class') ?? '',
      inMain: element.closest('main') !== null,
    })),
    allHrefs: all('a').map((element) => element.getAttribute('href')),
    mainText: all('main').map(textOf),
    h1InMain: all('main').some((element) => element.querySelector('h1') !== null),
    probeChildInMain: all('main').some(
      (element) => element.querySelector('[data-probe-child]') !== null,
    ),
    probeChildText: all('main')
      .map((element) => textOf(element))
      .join(' '),
    dangerousElements: {
      script: all('script').length,
      iframe: all('iframe').length,
      object: all('object').length,
      embed: all('embed').length,
      img: all('img').length,
    },
    handlerAttributes,
  };
}

export async function runScenarios({ window, document }) {
  const consoleCalls = [];
  const networkCalls = [];
  const storageCalls = [];

  // Capture any console output (AC-F03-10) instead of hiding it.
  const originalConsole = {};
  for (const level of ['error', 'warn', 'log', 'info', 'debug']) {
    originalConsole[level] = globalThis.console[level];
    globalThis.console[level] = (...args) => {
      consoleCalls.push(`${level}:${args.map((value) => String(value)).join(' ')}`);
    };
  }

  // Privacy spies: any network or storage attempt is recorded (REQ-F03-11).
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (...args) => {
    networkCalls.push(`fetch:${String(args[0])}`);
    return Promise.reject(new Error('unexpected network request'));
  };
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

  const scenarios = {};

  async function renderScenario(name, element) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    const consoleStart = consoleCalls.length;
    try {
      await act(async () => {
        root.render(element);
      });
      const facts = collect(container);
      facts.consoleCalls = consoleCalls.slice(consoleStart);
      scenarios[name] = facts;
      await act(async () => {
        root.unmount();
      });
    } finally {
      container.remove();
    }
  }

  for (const routePath of ROUTE_PATHS) {
    await renderScenario(
      `route:${routePath}`,
      <MemoryRouter initialEntries={[routePath]}>
        <AppRoutes />
      </MemoryRouter>,
    );
  }

  // AppShell may use NavLink, so it is rendered inside a MemoryRouter too.
  await renderScenario(
    'shell-direct',
    <MemoryRouter initialEntries={['/']}>
      <AppShell>
        <p data-probe-child="1">probe child content</p>
      </AppShell>
    </MemoryRouter>,
  );

  window.history.replaceState({}, '', '/');
  await renderScenario('app-default', <App />);

  for (const level of ['error', 'warn', 'log', 'info', 'debug']) {
    globalThis.console[level] = originalConsole[level];
  }
  globalThis.fetch = originalFetch;

  return {
    scenarios,
    consoleCalls,
    privacy: { networkCalls, storageCalls },
  };
}
