/**
 * F02 — `requestPersistentStorage` (AC-F02-8, REQ-F02-6, DR-67).
 *
 * The card fixes the matrix exactly:
 *   - `persist()` resolving `true` → `'granted'`;
 *   - `false` / `undefined` → `'denied'`;
 *   - missing `navigator.storage`, missing `persist`, a synchronous throw or a
 *     rejected promise → `'unavailable'`.
 * It never throws, never logs, reads no user data, and is called with no
 * arguments. Every case is deterministic: no network, no timers, no clock.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestPersistentStorage } from '../../../apps/web/src/storage/persist';

type PersistManager = Pick<StorageManager, 'persist'>;

const CONSOLE_METHODS = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function managerReturning(value: unknown): {
  manager: PersistManager;
  calls: unknown[][];
} {
  const calls: unknown[][] = [];
  const manager = {
    persist: (...args: unknown[]): Promise<unknown> => {
      calls.push(args);
      return Promise.resolve(value);
    },
  };

  return { manager: manager as unknown as PersistManager, calls };
}

describe('AC-F02-8 — the result mapping matrix', () => {
  it('resolves true → "granted"', async () => {
    const { manager, calls } = managerReturning(true);

    await expect(requestPersistentStorage(manager)).resolves.toBe('granted');
    expect(calls).toEqual([[]]);
  });

  it('resolves false → "denied"', async () => {
    const { manager, calls } = managerReturning(false);

    await expect(requestPersistentStorage(manager)).resolves.toBe('denied');
    expect(calls).toEqual([[]]);
  });

  it('resolves undefined → "denied" (the browser could not decide)', async () => {
    const { manager, calls } = managerReturning(undefined);

    await expect(requestPersistentStorage(manager)).resolves.toBe('denied');
    expect(calls).toEqual([[]]);
  });

  it('a manager without persist → "unavailable"', async () => {
    await expect(requestPersistentStorage({} as PersistManager)).resolves.toBe('unavailable');
  });

  it('a persist that is not a function → "unavailable"', async () => {
    const manager = { persist: 'yes' } as unknown as PersistManager;

    await expect(requestPersistentStorage(manager)).resolves.toBe('unavailable');
  });

  it('an undefined manager → "unavailable"', async () => {
    await expect(requestPersistentStorage(undefined)).resolves.toBe('unavailable');
  });

  it('a null manager → "unavailable"', async () => {
    const manager = null as unknown as PersistManager;

    await expect(requestPersistentStorage(manager)).resolves.toBe('unavailable');
  });

  it('a synchronous throw → "unavailable"', async () => {
    const manager = {
      persist: (): Promise<boolean> => {
        throw new Error('SENTINEL_PERSIST_THROW');
      },
    } as PersistManager;

    await expect(requestPersistentStorage(manager)).resolves.toBe('unavailable');
  });

  it('a rejected promise → "unavailable"', async () => {
    const manager = {
      persist: (): Promise<boolean> => Promise.reject(new Error('SENTINEL_PERSIST_REJECT')),
    } as PersistManager;

    await expect(requestPersistentStorage(manager)).resolves.toBe('unavailable');
  });

  it('never rejects, whatever the manager does', async () => {
    const hostile: PersistManager[] = [
      { persist: () => Promise.reject(new Error('boom')) } as PersistManager,
      {
        persist: () => {
          throw new Error('boom');
        },
      } as unknown as PersistManager,
      {} as PersistManager,
    ];

    for (const manager of hostile) {
      const outcome = await requestPersistentStorage(manager).then(
        (value) => ({ settled: 'resolved' as const, value }),
        () => ({ settled: 'rejected' as const }),
      );

      expect(outcome.settled).toBe('resolved');
      if (outcome.settled === 'resolved') {
        expect(outcome.value).toBe('unavailable');
      }
    }
  });
});

describe('AC-F02-8 — the default manager comes from navigator.storage', () => {
  it('uses navigator.storage.persist with no argument and reports granted', async () => {
    const calls: unknown[][] = [];
    vi.stubGlobal('navigator', {
      storage: {
        persist: (...args: unknown[]): Promise<boolean> => {
          calls.push(args);
          return Promise.resolve(true);
        },
      },
    });

    await expect(requestPersistentStorage()).resolves.toBe('granted');
    expect(calls).toEqual([[]]);
  });

  it('reports denied when the default manager denies', async () => {
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.resolve(false) } });

    await expect(requestPersistentStorage()).resolves.toBe('denied');
  });

  it('reports unavailable when navigator has no storage', async () => {
    vi.stubGlobal('navigator', {});

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });

  it('reports unavailable when navigator.storage has no persist', async () => {
    vi.stubGlobal('navigator', { storage: {} });

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });

  it('reports unavailable when the default persist throws', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        persist: (): Promise<boolean> => {
          throw new Error('SENTINEL_DEFAULT_THROW');
        },
      },
    });

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });

  it('reports unavailable when navigator itself is missing', async () => {
    vi.stubGlobal('navigator', undefined);

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });
});

describe('AC-F02-8 — no logs, no data reads, no network', () => {
  it('never calls console.* across the whole matrix', async () => {
    const spies = CONSOLE_METHODS.map((method) => vi.spyOn(console, method));

    await requestPersistentStorage(managerReturning(true).manager);
    await requestPersistentStorage(managerReturning(false).manager);
    await requestPersistentStorage(managerReturning(undefined).manager);
    await requestPersistentStorage({} as PersistManager);
    await requestPersistentStorage({
      persist: () => Promise.reject(new Error('silent')),
    } as unknown as PersistManager);

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('touches no other manager member and passes no arguments to persist', async () => {
    const accesses: string[] = [];
    const calls: unknown[][] = [];
    const manager = new Proxy(
      {},
      {
        get(_target, property) {
          const name = String(property);
          accesses.push(name);
          if (name !== 'persist') {
            return undefined;
          }

          return (...args: unknown[]): Promise<boolean> => {
            calls.push(args);
            return Promise.resolve(true);
          };
        },
      },
    ) as PersistManager;

    await expect(requestPersistentStorage(manager)).resolves.toBe('granted');

    expect(calls).toEqual([[]]);
    expect(accesses.length).toBeGreaterThan(0);
    expect(accesses.every((name) => name === 'persist')).toBe(true);
  });

  it('performs no network call and writes no browser storage', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const localStorageSet = vi.fn();
    vi.stubGlobal('localStorage', { setItem: localStorageSet, getItem: vi.fn() });

    await requestPersistentStorage(managerReturning(false).manager);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(localStorageSet).not.toHaveBeenCalled();
  });
});
