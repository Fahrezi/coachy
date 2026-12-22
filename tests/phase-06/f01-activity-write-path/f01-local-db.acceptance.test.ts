/**
 * F01 — the browser store wiring (AC-F01-8; REQ-F01-8, REQ-F01-9).
 *
 * Contract under test: `createBrowserActivityStore()` builds the real store from
 * `createLocalAdapter({ now })` and is called only from the F03 provider — never
 * at module import time. In the QA environment there is no IndexedDB (DR-74 §C),
 * so this suite pins the *wiring*: importing the module is side-effect free,
 * building the store does not throw, the returned surface is exactly the three
 * `ActivityStore` operations, and a read settles instead of crashing the process.
 *
 * The real Dexie database is exercised by the browser build plus the source pins
 * (single `crypto.subtle` call site, no top-level adapter construction); nothing
 * here opens a database.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBrowserActivityStore } from '../../../apps/web/src/storage/localDb';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('AC-F01-8 — createBrowserActivityStore', () => {
  it('builds the three-operation store surface without a database and never logs', async () => {
    // Precondition: this environment has no IndexedDB (DR-74 §C).
    expect((globalThis as { indexedDB?: unknown }).indexedDB).toBeUndefined();

    const spies = (['log', 'error', 'warn', 'info', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    let store: ReturnType<typeof createBrowserActivityStore> | undefined;
    expect(() => {
      store = createBrowserActivityStore();
    }, 'building the store must not touch a browser API eagerly').not.toThrow();

    if (store === undefined) {
      throw new Error('createBrowserActivityStore() did not return an ActivityStore');
    }

    expect(typeof store.listActivities).toBe('function');
    expect(typeof store.saveActivity).toBe('function');
    expect(typeof store.listPlans).toBe('function');

    // Without IndexedDB the read must settle (here: reject) rather than throw
    // synchronously or leave an unhandled rejection behind.
    const pending = store.listActivities();
    expect(pending).toBeInstanceOf(Promise);
    await pending.then(
      () => undefined,
      () => undefined,
    );

    const logged = spies.flatMap((spy) => spy.mock.calls);
    expect(logged, 'the store must never log health data or adapter errors').toEqual([]);
  });
});
