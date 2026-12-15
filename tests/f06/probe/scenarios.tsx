/**
 * F06 render scenarios: mounts the real `apps/web/src/dev/LoadDemoProfileStub`
 * component and the real route tree (Settings guard) with React 19 + jsdom.
 *
 * Derived from the F06 feature card (REQ-F06-1..REQ-F06-8, AC-F06-1..AC-F06-9):
 *   - default export renders one button labelled `Load demo profile`
 *   - click writes localStorage['coach.dev.demoProfileStub'] = '1' and renders
 *     `Demo profile stub loaded — placeholder only, no training data`
 *   - second click is idempotent
 *   - pre-existing marker value behaves the same; storage is never read
 *   - localStorage.setItem throwing (quota/privacy mode) must not crash
 *   - Settings mounts the stub only when import.meta.env.DEV is true
 *   - no network, no console output, no dangerous elements, no fixed widths
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LoadDemoProfileStub from '../../../apps/web/src/dev/LoadDemoProfileStub';
import { AppRoutes } from '../../../apps/web/src/App';

const BUTTON_LABEL = 'Load demo profile';
const MARKER_KEY = 'coach.dev.demoProfileStub';
const MARKER_VALUE = '1';
const CONFIRMATION_TEXT = 'Demo profile stub loaded — placeholder only, no training data';
const SENTINEL_FAILURE = 'SENTINEL_STORAGE_FAILURE';

const setImmediateReal = globalThis.setImmediate;
const flush = () => new Promise((resolve) => setImmediateReal(resolve));

function textOf(element) {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function textBefore(container, element) {
  const walker = document.createTreeWalker(container, 4);
  let collected = '';
  let node = walker.nextNode();
  while (node) {
    if (!element.contains(node)) {
      const position = node.compareDocumentPosition(element);
      // 4 = DOCUMENT_POSITION_FOLLOWING: `element` comes after this text node.
      if (position & 4) {
        collected += `${node.nodeValue ?? ''} `;
      } else {
        break;
      }
    }
    node = walker.nextNode();
  }
  return collected.replace(/\s+/g, ' ').trim();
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
      const value = Number(match[1]);
      if (value > 320) inlineWidths.push(value);
    }
  }
  const main = container.querySelector('main');
  const buttons = all('button').map((element) => ({
    text: textOf(element),
    type: element.getAttribute('type'),
    className: element.getAttribute('class') ?? '',
    inMain: element.closest('main') !== null,
    beforeText: main ? textBefore(main, element) : '',
  }));
  const stubButton = all('button').find((element) => textOf(element) === BUTTON_LABEL);
  return {
    text: textOf(container),
    h1: all('h1').map(textOf),
    headingCount: all('h1,h2,h3,h4,h5,h6').length,
    mainCount: all('main').length,
    mainText: main ? textOf(main) : '',
    navCount: all('nav').length,
    headerCount: all('header').length,
    navLinks: all('nav a').map((element) => ({
      text: textOf(element),
      href: element.getAttribute('href'),
      ariaCurrent: element.getAttribute('aria-current'),
      className: element.getAttribute('class') ?? '',
      inMain: element.closest('main') !== null,
    })),
    allHrefs: all('a').map((element) => element.getAttribute('href')),
    buttons,
    stubButtonIndex: stubButton ? all('button').indexOf(stubButton) : -1,
    stubButtonBeforeText: stubButton && main ? textBefore(main, stubButton) : '',
    stubButtonClass: stubButton ? (stubButton.getAttribute('class') ?? '') : '',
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

export async function runScenarios({ window, document, dev }) {
  const consoleCalls = [];
  const networkCalls = [];
  const storageCalls = [];
  const problems = [];

  const onProblem = (value) => problems.push(String(value?.message ?? value));
  process.on('unhandledRejection', onProblem);
  process.on('uncaughtException', onProblem);
  const onWindowError = (event) => {
    problems.push(`window-error:${event?.message ?? String(event?.error ?? 'unknown')}`);
  };
  window.addEventListener('error', onWindowError);

  const originalConsole = {};
  for (const level of ['error', 'warn', 'log', 'info', 'debug', 'trace']) {
    originalConsole[level] = globalThis.console[level];
    globalThis.console[level] = (...args) => {
      consoleCalls.push(`${level}:${args.map((value) => String(value)).join(' ')}`);
    };
  }

  // Network spies: any request attempt is recorded and rejected.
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
  if (typeof window.navigator?.sendBeacon === 'function') {
    window.navigator.sendBeacon = (...args) => {
      networkCalls.push(`sendBeacon:${String(args[0])}`);
      return false;
    };
  }

  // Storage spies: methods delegate to the real jsdom storage while recording.
  const realStorage = window.localStorage;
  const rawStorage = {
    setItem: realStorage.setItem.bind(realStorage),
    getItem: realStorage.getItem.bind(realStorage),
    clear: realStorage.clear.bind(realStorage),
    removeItem: realStorage.removeItem.bind(realStorage),
    key: realStorage.key.bind(realStorage),
  };

  const realSessionStorage = window.sessionStorage;
  rawStorage.sessionClear = realSessionStorage.clear.bind(realSessionStorage);
  rawStorage.sessionSnapshot = () => {
    const keys = [];
    for (let index = 0; index < realSessionStorage.length; index += 1) {
      keys.push(realSessionStorage.key(index));
    }
    return keys.sort();
  };

  function makeStorageProxy(storage, label) {
    const methods = ['setItem', 'getItem', 'removeItem', 'clear', 'key'];
    const wrappers = {};
    for (const method of methods) {
      wrappers[method] = (...args) => {
        storageCalls.push(`${label}.${method}:${String(args[0])}`);
        return Reflect.apply(storage[method], storage, args);
      };
    }
    return new Proxy(storage, {
      get(target, prop, receiver) {
        if (typeof prop === 'string' && methods.includes(prop)) {
          return wrappers[prop];
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === 'function' ? value.bind(target) : value;
      },
      set(target, prop, value) {
        storageCalls.push(`${label}.set:${String(prop)}`);
        return Reflect.set(target, prop, value, target);
      },
    });
  }

  const localProxy = makeStorageProxy(realStorage, 'localStorage');
  const sessionProxy = makeStorageProxy(realSessionStorage, 'sessionStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    value: localProxy,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, 'localStorage', {
    value: localProxy,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: sessionProxy,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, 'sessionStorage', {
    value: sessionProxy,
    configurable: true,
    writable: true,
  });

  function snapshotLocal() {
    const keys = [];
    for (let index = 0; index < realStorage.length; index += 1) {
      keys.push(realStorage.key(index));
    }
    keys.sort();
    const values = {};
    for (const key of keys) values[key] = rawStorage.getItem(key);
    return { length: realStorage.length, keys, values };
  }

  function resetStorage() {
    rawStorage.clear();
    rawStorage.sessionClear();
  }

  const report = {
    envDev: Boolean(dev),
    direct: {},
    directPreloaded: {},
    directStorageFailure: {},
    settings: {},
    routes: {},
    consoleCalls,
    problems,
  };

  async function settle() {
    for (let index = 0; index < 6; index += 1) {
      await act(async () => {
        await Promise.resolve();
        await flush();
      });
    }
  }

  async function startScenario() {
    resetStorage();
    return {
      consoleStart: consoleCalls.length,
      networkStart: networkCalls.length,
      storageStart: storageCalls.length,
      problemsStart: problems.length,
    };
  }

  function endScenario(starts) {
    return {
      consoleCalls: consoleCalls.slice(starts.consoleStart),
      networkCalls: networkCalls.slice(starts.networkStart),
      storageCalls: storageCalls.slice(starts.storageStart),
      problems: problems.slice(starts.problemsStart),
    };
  }

  async function render(element) {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(element);
    });
    await settle();
    return { container, root };
  }

  async function clickButton({ container }, label) {
    const button = Array.from(container.querySelectorAll('button')).find(
      (element) => textOf(element) === label,
    );
    if (!button) return { found: false, error: null };
    let error = null;
    try {
      await act(async () => {
        button.dispatchEvent(
          new window.MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
        );
        await flush();
      });
      await settle();
    } catch (caught) {
      error = String(caught?.stack ?? caught);
    }
    return { found: true, error };
  }

  async function unmount({ container, root }) {
    try {
      await act(async () => {
        root.unmount();
      });
      await flush();
    } finally {
      container.remove();
    }
  }

  // 1. Direct component: initial, one click, second click.
  {
    const starts = await startScenario();
    const mounted = await render(<LoadDemoProfileStub />);
    const initial = collect(mounted.container);
    const initialSnapshot = snapshotLocal();
    const initialCalls = endScenario(starts);

    const firstClick = await clickButton(mounted, BUTTON_LABEL);
    const afterFirst = collect(mounted.container);
    const afterFirstSnapshot = snapshotLocal();
    const firstCalls = endScenario(starts);

    const secondClick = await clickButton(mounted, BUTTON_LABEL);
    const afterSecond = collect(mounted.container);
    const afterSecondSnapshot = snapshotLocal();
    const secondCalls = endScenario(starts);

    await unmount(mounted);
    report.direct = {
      initial,
      initialSnapshot,
      initialCalls,
      firstClick,
      afterFirst,
      afterFirstSnapshot,
      firstCalls,
      secondClick,
      afterSecond,
      afterSecondSnapshot,
      secondCalls,
      finalCalls: endScenario(starts),
    };
  }

  // 2. Direct component with the marker already holding '1'.
  {
    const starts = await startScenario();
    rawStorage.setItem(MARKER_KEY, MARKER_VALUE);
    const preSnapshot = snapshotLocal();
    const mounted = await render(<LoadDemoProfileStub />);
    const initial = collect(mounted.container);
    const initialSnapshot = snapshotLocal();
    const initialCalls = endScenario(starts);

    const click = await clickButton(mounted, BUTTON_LABEL);
    const after = collect(mounted.container);
    const afterSnapshot = snapshotLocal();
    const afterCalls = endScenario(starts);

    await unmount(mounted);
    report.directPreloaded = {
      preSnapshot,
      initial,
      initialSnapshot,
      initialCalls,
      click,
      after,
      afterSnapshot,
      afterCalls,
      finalCalls: endScenario(starts),
    };
  }

  // 3. Direct component with a throwing localStorage (quota / privacy mode).
  {
    const starts = await startScenario();
    const failing = {
      length: 0,
      setItem(key) {
        storageCalls.push(`failingLocalStorage.setItem:${String(key)}`);
        throw new Error(SENTINEL_FAILURE);
      },
      getItem(key) {
        storageCalls.push(`failingLocalStorage.getItem:${String(key)}`);
        throw new Error(SENTINEL_FAILURE);
      },
      removeItem(key) {
        storageCalls.push(`failingLocalStorage.removeItem:${String(key)}`);
        throw new Error(SENTINEL_FAILURE);
      },
      clear() {
        storageCalls.push('failingLocalStorage.clear:undefined');
        throw new Error(SENTINEL_FAILURE);
      },
      key() {
        storageCalls.push('failingLocalStorage.key:undefined');
        throw new Error(SENTINEL_FAILURE);
      },
    };
    const windowDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    const globalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    let overrideApplied = false;
    try {
      Object.defineProperty(globalThis, 'localStorage', {
        value: failing,
        configurable: true,
        writable: true,
      });
      try {
        Object.defineProperty(window, 'localStorage', {
          value: failing,
          configurable: true,
          writable: true,
        });
      } catch {
        // jsdom may expose localStorage as a non-configurable accessor; the bare
        // global override above is what the bundled source resolves.
      }
      overrideApplied = true;
    } catch {
      overrideApplied = false;
    }

    let mountError = null;
    let mounted = null;
    try {
      mounted = await render(<LoadDemoProfileStub />);
    } catch (caught) {
      mountError = String(caught?.stack ?? caught);
    }
    const initial = mounted ? collect(mounted.container) : null;
    const click = mounted
      ? await clickButton(mounted, BUTTON_LABEL)
      : { found: false, error: null };
    const after = mounted ? collect(mounted.container) : null;
    const calls = endScenario(starts);

    if (mounted) await unmount(mounted);
    if (windowDescriptor) {
      Object.defineProperty(window, 'localStorage', windowDescriptor);
    } else {
      delete window.localStorage;
    }
    if (globalDescriptor) {
      Object.defineProperty(globalThis, 'localStorage', globalDescriptor);
    }

    report.directStorageFailure = {
      overrideApplied,
      mountError,
      initial,
      click,
      after,
      calls,
    };
  }

  // 4. Settings route with the env flag from the bundle.
  {
    const starts = await startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const initial = collect(mounted.container);
    const initialSnapshot = snapshotLocal();
    const initialCalls = endScenario(starts);

    const firstClick = await clickButton(mounted, BUTTON_LABEL);
    const afterFirst = collect(mounted.container);
    const afterFirstSnapshot = snapshotLocal();
    const firstCalls = endScenario(starts);

    const secondClick = await clickButton(mounted, BUTTON_LABEL);
    const afterSecond = collect(mounted.container);
    const afterSecondSnapshot = snapshotLocal();
    const secondCalls = endScenario(starts);

    await unmount(mounted);
    report.settings = {
      initial,
      initialSnapshot,
      initialCalls,
      firstClick,
      afterFirst,
      afterFirstSnapshot,
      firstCalls,
      secondClick,
      afterSecond,
      afterSecondSnapshot,
      secondCalls,
      finalCalls: endScenario(starts),
    };
  }

  // 5. Other routes stay untouched by the Settings-only mount.
  for (const routePath of ['/plan', '/reviews', '/nope']) {
    const starts = await startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={[routePath]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const facts = collect(mounted.container);
    const snapshot = snapshotLocal();
    const calls = endScenario(starts);
    await unmount(mounted);
    report.routes[routePath] = { facts, snapshot, calls };
  }

  window.removeEventListener('error', onWindowError);
  for (const level of Object.keys(originalConsole)) {
    globalThis.console[level] = originalConsole[level];
  }
  globalThis.fetch = originalFetch;
  process.off('unhandledRejection', onProblem);
  process.off('uncaughtException', onProblem);

  report.confirmationText = CONFIRMATION_TEXT;
  return report;
}
