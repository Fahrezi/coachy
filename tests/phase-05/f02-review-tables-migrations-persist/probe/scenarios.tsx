/**
 * F02 banner scenarios: mounts the real `apps/web/src/routes/SettingsPage.tsx`
 * and the real route tree under React 19 + jsdom, controlling
 * `navigator.storage` per scenario.
 *
 * Derived from the F02 card (REQ-F02-6, REQ-F02-7, AC-F02-8 … AC-F02-10):
 *   - `denied` renders exactly one `role="status"` region with the fixed text;
 *   - `granted` / `unavailable` (no storage, throw, rejection, non-function)
 *     render nothing and never throw or log;
 *   - persistence is requested exactly once per mount, also when the manager
 *     identity is unstable across re-renders;
 *   - Settings keeps its h1, placeholder copy, four nav links and no new control;
 *   - no network, no console output, no browser-storage write, no user data.
 */
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';

// This probe sits one level deeper than the F06 one (`tests/phase-05/f02-…/probe`),
// so the repo-root hop is four `..` segments and not three.
import { AppRoutes } from '../../../../apps/web/src/App';
import SettingsPage from '../../../../apps/web/src/routes/SettingsPage';

const BANNER_TEXT =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

const SENTINEL_THROW = 'SENTINEL_PERSIST_THROW';
const SENTINEL_REJECT = 'SENTINEL_PERSIST_REJECT';

const setImmediateReal = globalThis.setImmediate;
const flush = () => new Promise((resolve) => setImmediateReal(resolve));

function textOf(element) {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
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

  const main = container.querySelector('main');
  const text = textOf(container);

  return {
    text,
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
      inMain: element.closest('main') !== null,
    })),
    buttons: all('button').map((element) => ({
      text: textOf(element),
      type: element.getAttribute('type'),
      inMain: element.closest('main') !== null,
    })),
    statusRegions: all('[role]')
      .filter((element) => (element.getAttribute('role') ?? '') === 'status')
      .map((element) => ({
        tag: element.tagName,
        role: element.getAttribute('role'),
        text: textOf(element),
        childElementCount: element.childElementCount,
        inMain: element.closest('main') !== null,
        className: element.getAttribute('class') ?? '',
      })),
    forms: all('form').length,
    inputs: all('input,select,textarea').length,
    anchors: all('a').map((element) => element.getAttribute('href')),
    testIds: all('[data-testid]').map((element) => element.getAttribute('data-testid')),
    bannerOccurrences: text.split(BANNER_TEXT).length - 1,
    placeholderPresent: /Settings arrive in a later phase/.test(text),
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

export async function runScenarios({ window, document, dev, stub, stubMode }) {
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
  const realLocal = window.localStorage;
  const realSession = window.sessionStorage;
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

  const localProxy = makeStorageProxy(realLocal, 'localStorage');
  const sessionProxy = makeStorageProxy(realSession, 'sessionStorage');
  for (const [name, value] of [
    ['localStorage', localProxy],
    ['sessionStorage', sessionProxy],
  ]) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    Object.defineProperty(window, name, { value, configurable: true, writable: true });
  }

  const resetStorage = () => {
    realLocal.clear();
    realSession.clear();
  };

  const navigatorObject = window.navigator;

  /** Install a manager for the next mount, or remove `navigator.storage`. */
  function setStorageManager(descriptor) {
    if (descriptor === undefined) {
      delete navigatorObject.storage;
      return;
    }
    // A data descriptor (`{ value }`) and an accessor descriptor (`{ get }`, the
    // unstable-identity case) are mutually exclusive: `writable` may only be
    // specified for the former, or `defineProperty` throws a TypeError.
    const base =
      typeof descriptor.get === 'function' || typeof descriptor.set === 'function'
        ? { configurable: true, enumerable: true }
        : { configurable: true, writable: true };
    Object.defineProperty(navigatorObject, 'storage', { ...base, ...descriptor });
  }

  /** A manager whose `persist()` resolves `value` and counts its calls. */
  function makeManager(value) {
    const state = { calls: 0, args: [] };
    const manager = {
      persist: (...args) => {
        state.calls += 1;
        state.args.push(args);
        if (value === 'THROW') {
          throw new Error(SENTINEL_THROW);
        }
        if (value === 'REJECT') {
          return Promise.reject(new Error(SENTINEL_REJECT));
        }

        return Promise.resolve(value);
      },
    };

    return { manager, state };
  }

  async function settle() {
    for (let index = 0; index < 6; index += 1) {
      await act(async () => {
        await Promise.resolve();
        await flush();
      });
    }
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

  async function click(container, predicate) {
    const element = Array.from(container.querySelectorAll('button')).find(predicate);
    if (!element) {
      return { found: false, error: null };
    }
    let error = null;
    try {
      await act(async () => {
        element.dispatchEvent(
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

  const report = { envDev: Boolean(dev), scenarios: {}, consoleCalls, problems };

  function startScenario() {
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

  /** Mount `<SettingsPage />` once with the given navigator descriptor. */
  async function mountDirect(name, descriptor, afterFacts) {
    setStorageManager(descriptor);
    const starts = startScenario();
    const mounted = await render(<SettingsPage />);
    const facts = collect(mounted.container);

    let extra = {};
    if (afterFacts) {
      extra = await afterFacts(mounted);
    }

    const calls = endScenario(starts);
    await unmount(mounted);
    delete navigatorObject.storage;
    report.scenarios[name] = { facts, ...extra, ...calls };
  }

  // granted / denied / undefined / unavailable matrix -----------------------
  {
    const granted = makeManager(true);
    await mountDirect('granted', { value: granted.manager }, async () => ({
      persistCalls: granted.state.calls,
      persistArgs: granted.state.args,
    }));
  }

  {
    const deniedFalse = makeManager(false);
    await mountDirect('deniedFalse', { value: deniedFalse.manager }, async () => ({
      persistCalls: deniedFalse.state.calls,
      persistArgs: deniedFalse.state.args,
    }));
  }

  {
    const deniedUndefined = makeManager(undefined);
    await mountDirect('deniedUndefined', { value: deniedUndefined.manager }, async () => ({
      persistCalls: deniedUndefined.state.calls,
      persistArgs: deniedUndefined.state.args,
    }));
  }

  await mountDirect('noStorage', undefined, async () => ({ persistCalls: 0 }));

  {
    const throwing = makeManager('THROW');
    await mountDirect('persistThrows', { value: throwing.manager }, async () => ({
      persistCalls: throwing.state.calls,
    }));
  }

  {
    const rejecting = makeManager('REJECT');
    await mountDirect('persistRejects', { value: rejecting.manager }, async () => ({
      persistCalls: rejecting.state.calls,
    }));
  }

  await mountDirect('persistNonFunction', { value: { persist: 'yes' } }, async () => ({
    persistCalls: 0,
  }));

  // Route tree: /settings with a denying manager ---------------------------
  {
    const denied = makeManager(false);
    setStorageManager({ value: denied.manager });
    const starts = startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const facts = collect(mounted.container);
    const persistCalls = denied.state.calls;
    const calls = endScenario(starts);
    await unmount(mounted);
    delete navigatorObject.storage;
    report.scenarios.routeDenied = { facts, persistCalls, ...calls };
  }

  // Route tree: /plan with a denying manager (Settings must be the only caller)
  {
    const denied = makeManager(false);
    setStorageManager({ value: denied.manager });
    const starts = startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={['/plan']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const facts = collect(mounted.container);
    const persistCalls = denied.state.calls;
    const calls = endScenario(starts);
    await unmount(mounted);
    delete navigatorObject.storage;
    report.scenarios.routeOther = { facts, persistCalls, ...calls };
  }

  // Unstable manager identity across re-renders ----------------------------
  {
    const creations = [];
    const states = [];
    setStorageManager({
      get() {
        const state = { calls: 0 };
        states.push(state);
        creations.push(creations.length);
        return {
          persist: () => {
            state.calls += 1;
            return Promise.resolve(false);
          },
        };
      },
    });

    function RerenderHost() {
      const [tick, setTick] = useState(0);

      return (
        <div>
          <SettingsPage />
          <button type="button" onClick={() => setTick((value) => value + 1)}>
            rerender
          </button>
          <span data-tick={tick} />
        </div>
      );
    }

    const starts = startScenario();
    const mounted = await render(<RerenderHost />);
    const afterMount = collect(mounted.container);
    const callsAfterMount = states.reduce((total, state) => total + state.calls, 0);

    const firstClick = await click(mounted.container, (button) => textOf(button) === 'rerender');
    const afterFirst = collect(mounted.container);
    const callsAfterFirst = states.reduce((total, state) => total + state.calls, 0);

    const secondClick = await click(mounted.container, (button) => textOf(button) === 'rerender');
    const afterSecond = collect(mounted.container);
    const callsAfterSecond = states.reduce((total, state) => total + state.calls, 0);
    const calls = endScenario(starts);
    await unmount(mounted);
    delete navigatorObject.storage;

    report.scenarios.unstableIdentity = {
      managerCreations: creations.length,
      callsAfterMount,
      callsAfterFirst,
      callsAfterSecond,
      statusRegionsAfterMount: afterMount.statusRegions,
      statusRegionsAfterFirst: afterFirst.statusRegions,
      statusRegionsAfterSecond: afterSecond.statusRegions,
      firstClick,
      secondClick,
      ...calls,
    };
  }

  // DEV bundle: the F06 demo stub must survive next to the banner ----------
  if (dev) {
    const denied = makeManager(false);
    setStorageManager({ value: denied.manager });
    const starts = startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const facts = collect(mounted.container);
    const persistCalls = denied.state.calls;
    const calls = endScenario(starts);
    await unmount(mounted);
    delete navigatorObject.storage;
    report.scenarios.devTrueDenied = { facts, persistCalls, ...calls };
  }

  // Stubbed helper: an unknown result value must render nothing -------------
  if (stubMode) {
    // The stub's counter is bundle-wide (every earlier mount already called it),
    // so the baseline is recorded for the per-scenario delta assertion.
    report.stubCallsBefore = stub.calls;
    const starts = startScenario();
    const mounted = await render(
      <MemoryRouter initialEntries={['/settings']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    const facts = collect(mounted.container);
    const calls = endScenario(starts);
    await unmount(mounted);
    report.scenarios.stubUnknown = { facts, stubCalls: stub.calls, ...calls };
  }

  window.removeEventListener('error', onWindowError);
  for (const level of Object.keys(originalConsole)) {
    globalThis.console[level] = originalConsole[level];
  }
  globalThis.fetch = originalFetch;
  process.off('unhandledRejection', onProblem);
  process.off('uncaughtException', onProblem);

  return report;
}
