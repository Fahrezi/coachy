import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { requestPersistentStorage } from './persist';

/** A manager double: only `persist` is part of the contract, and it may misbehave. */
function managerWith(persist: (...args: never[]) => unknown): Pick<StorageManager, 'persist'> {
  return { persist } as unknown as Pick<StorageManager, 'persist'>;
}

/** Console spies for the "never logs" promise of the helper. */
function consoleSpies() {
  return (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    vi.spyOn(console, method),
  );
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('requestPersistentStorage result matrix', () => {
  it('AC-F02-8: persist() resolving true is granted', async () => {
    await expect(requestPersistentStorage(managerWith(async () => true))).resolves.toBe('granted');
  });

  it('AC-F02-8: persist() resolving false is denied', async () => {
    await expect(requestPersistentStorage(managerWith(async () => false))).resolves.toBe('denied');
  });

  it('AC-F02-8: persist() resolving undefined is denied', async () => {
    await expect(requestPersistentStorage(managerWith(async () => undefined))).resolves.toBe(
      'denied',
    );
  });

  it('AC-F02-8: persist() resolving a non-boolean is denied, never granted', async () => {
    const persist = (): Promise<unknown> => Promise.resolve('maybe');

    expect(await requestPersistentStorage(managerWith(persist))).toBe('denied');
    expect(await requestPersistentStorage(managerWith(() => 1))).toBe('denied');
    expect(await requestPersistentStorage(managerWith(() => null))).toBe('denied');
  });

  it('AC-F02-8: a synchronously thrown persist is unavailable', async () => {
    const manager = {
      persist: (): never => {
        throw new Error('SecurityError: nope');
      },
    } as unknown as Pick<StorageManager, 'persist'>;

    await expect(requestPersistentStorage(manager)).resolves.toBe('unavailable');
  });

  it('AC-F02-8: a rejected persist is unavailable', async () => {
    const persist = (): Promise<boolean> => Promise.reject(new Error('AbortError'));

    await expect(requestPersistentStorage(managerWith(persist))).resolves.toBe('unavailable');
  });

  it('AC-F02-8: a manager without a callable persist is unavailable', async () => {
    const nonFunction = { persist: 'yes' } as unknown as Pick<StorageManager, 'persist'>;
    const missing = {} as unknown as Pick<StorageManager, 'persist'>;

    await expect(requestPersistentStorage(nonFunction)).resolves.toBe('unavailable');
    await expect(requestPersistentStorage(missing)).resolves.toBe('unavailable');
  });

  it('AC-F02-8: no manager and no navigator.storage (jsdom) is unavailable', async () => {
    expect(typeof navigator === 'undefined' ? undefined : navigator.storage).toBeUndefined();

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });

  it('AC-F02-8: navigator.storage.persist is used when no manager is injected', async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal('navigator', { storage: { persist } });

    await expect(requestPersistentStorage()).resolves.toBe('granted');
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('AC-F02-8: navigator without a storage member is unavailable', async () => {
    vi.stubGlobal('navigator', {});

    await expect(requestPersistentStorage()).resolves.toBe('unavailable');
  });

  it('AC-F02-8: persist receives the manager as this, so a browser method is not detached', async () => {
    const calls: unknown[] = [];
    const manager = {
      persist(this: unknown): Promise<boolean> {
        calls.push(this);
        return Promise.resolve(true);
      },
    } as unknown as Pick<StorageManager, 'persist'>;

    await expect(requestPersistentStorage(manager)).resolves.toBe('granted');
    expect(calls).toStrictEqual([manager]);
  });

  it('AC-F02-8: never throws and never logs, for every failure mode', async () => {
    const spies = consoleSpies();
    const managers = [
      managerWith(async () => true),
      managerWith(async () => false),
      managerWith(() => undefined),
      {
        persist: (): never => {
          throw new TypeError('boom');
        },
      } as unknown as Pick<StorageManager, 'persist'>,
      managerWith(() => Promise.reject(new Error('boom'))),
      {} as unknown as Pick<StorageManager, 'persist'>,
      undefined,
    ];

    for (const manager of managers) {
      const result: unknown = await requestPersistentStorage(manager).catch(
        (caught: unknown) => `threw: ${String(caught)}`,
      );
      expect(['granted', 'denied', 'unavailable']).toContain(result);
    }

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('persist helper posture', () => {
  it('AC-F02-11: reads no data and touches no storage other than the permission request', async () => {
    const persist = vi.fn(async () => false);
    const manager = { persist } as unknown as Pick<StorageManager, 'persist'>;

    await requestPersistentStorage(manager);

    expect(Object.keys(manager)).toStrictEqual(['persist']);
    expect(persist.mock.calls).toStrictEqual([[]]);
  });

  it('AC-F02-11: no network surface is imported or called', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const xhrMock = vi.fn();
    vi.stubGlobal('XMLHttpRequest', xhrMock);

    await requestPersistentStorage(managerWith(async () => true));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(xhrMock).not.toHaveBeenCalled();
  });

  it('AC-F02-8: is idempotent from the caller’s point of view — one call, one answer', async () => {
    const persist = vi.fn(async () => true);
    const manager = { persist } as unknown as Pick<StorageManager, 'persist'>;

    expect(await requestPersistentStorage(manager)).toBe('granted');
    expect(persist).toHaveBeenCalledTimes(1);
  });
});
