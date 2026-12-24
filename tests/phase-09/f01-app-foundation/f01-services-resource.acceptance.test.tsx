/**
 * F01 — `AppServices` seam and `useResource` (AC-F01-2, AC-F01-3; REQ-F01-2,
 * REQ-F01-3; DR-110 A).
 *
 * Acceptance over the real modules under `apps/web/src/app/**` with a fake
 * adapter (no IndexedDB, no Dexie) and an injected clock/zone:
 * - the provider hands the exact services object to `useAppServices`; a missing
 *   provider is a wiring error, never a silent fallback;
 * - `createBrowserAppServices` builds the full adapter/clock/zone contract;
 *   `getBrowserAppServices` is a lazy singleton; importing opens no database;
 * - `useResource` covers loading → ready/empty/error, `reload()`, dependency
 *   changes and cancellation on unmount with no console output and no rejection.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  AppServicesProvider,
  createBrowserAppServices,
  getBrowserAppServices,
  useAppServices,
  type AppServices,
} from '../../../apps/web/src/app/services';
import { useResource } from '../../../apps/web/src/app/useResource';
import { createFakeAdapter, makeServices, NOW, TIME_ZONE } from './f01-fixtures';

function fakeServices(): AppServices {
  return makeServices(createFakeAdapter().adapter);
}

function RequiredProbe(): ReactElement {
  const services = useAppServices();

  return (
    <span data-testid="zone">
      {services.timeZone}:{services.now()}
    </span>
  );
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function ResourceProbe({
  load,
  deps = [],
}: {
  readonly load: (services: AppServices) => Promise<unknown>;
  readonly deps?: readonly unknown[];
}): ReactElement {
  const resource = useResource(load, deps);

  return (
    <div>
      <span data-testid="status">{resource.status}</span>
      <span data-testid="data">{JSON.stringify(resource.data)}</span>
      <span data-testid="error">{resource.error === null ? 'null' : 'error'}</span>
      <button type="button" onClick={resource.reload}>
        reload
      </button>
    </div>
  );
}

function renderProbe(load: (services: AppServices) => Promise<unknown>, deps?: unknown[]) {
  return render(
    <AppServicesProvider services={fakeServices()}>
      <ResourceProbe load={load} deps={deps} />
    </AppServicesProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F01-2 — the AppServices seam is injected, never built in a component', () => {
  it('the provider hands the exact services object to useAppServices', () => {
    const services = fakeServices();

    render(
      <AppServicesProvider services={services}>
        <RequiredProbe />
      </AppServicesProvider>,
    );

    expect(screen.getByTestId('zone').textContent).toBe(`${TIME_ZONE}:${NOW}`);
  });

  it('useAppServices throws outside a provider instead of building a store', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<RequiredProbe />)).toThrow(/provider/i);
    errorSpy.mockRestore();
  });

  it('createBrowserAppServices builds adapter + ISO clock + non-empty zone; getBrowserAppServices is a lazy singleton', () => {
    const first = createBrowserAppServices();
    const second = createBrowserAppServices();

    expect(first).not.toBe(second);
    expect(first.now()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(typeof first.timeZone).toBe('string');
    expect(first.timeZone.length).toBeGreaterThan(0);
    for (const method of ['read', 'write', 'list', 'delete', 'export', 'import', 'onChange']) {
      expect(typeof (first.adapter as unknown as Record<string, unknown>)[method]).toBe('function');
    }
    expect(getBrowserAppServices()).toBe(getBrowserAppServices());
  });
});

describe('AC-F01-3 — useResource lifecycle is loading | ready | empty | error', () => {
  it('starts loading, then ready with the data and the injected services', async () => {
    const load = vi.fn(async (services: AppServices) => [`zone:${services.timeZone}`]);

    renderProbe(load);

    expect(screen.getByTestId('status').textContent).toBe('loading');
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('ready');
    });
    expect(screen.getByTestId('data').textContent).toBe(`["zone:${TIME_ZONE}"]`);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('reports empty for an empty array, null or undefined result', async () => {
    for (const value of [[], null, undefined]) {
      renderProbe(async () => value);
      await waitFor(() => {
        expect(screen.getByTestId('status').textContent).toBe('empty');
      });
      cleanup();
    }
  });

  it('reports error with no raw message or console output and recovers on reload', async () => {
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    let fail = true;
    const load = vi.fn(async () => {
      if (fail) {
        throw new Error('secret failure');
      }
      return ['ok'];
    });

    renderProbe(load);
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('error');
    });
    expect(screen.getByTestId('data').textContent).toBe('null');
    expect(document.body.textContent).not.toContain('secret failure');

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'reload' }));

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('ready');
    });
    expect(screen.getByTestId('data').textContent).toBe('["ok"]');
    expect(load).toHaveBeenCalledTimes(2);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('reload() re-runs the loader after a ready result', async () => {
    let version = 0;
    const load = vi.fn(async () => {
      version += 1;
      return version;
    });

    renderProbe(load);
    await waitFor(() => {
      expect(screen.getByTestId('data').textContent).toBe('1');
    });

    fireEvent.click(screen.getByRole('button', { name: 'reload' }));
    await waitFor(() => {
      expect(screen.getByTestId('data').textContent).toBe('2');
    });
  });

  it('cancels on unmount: no state write, no console output for a late resolve or rejection', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    const resolved = deferred<string>();
    const first = renderProbe(() => resolved.promise);
    first.unmount();
    resolved.resolve('late');
    await Promise.resolve();
    await Promise.resolve();

    const rejected = deferred<string>();
    const second = renderProbe(() => rejected.promise);
    second.unmount();
    rejected.reject(new Error('late failure'));
    await Promise.resolve();
    await Promise.resolve();

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('drops a stale result when the dependencies change', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    let calls = 0;
    const loader = (): Promise<string> => {
      calls += 1;
      return calls === 1 ? first.promise : second.promise;
    };
    const services = fakeServices();
    const { rerender } = render(
      <AppServicesProvider services={services}>
        <ResourceProbe load={loader} deps={[1]} />
      </AppServicesProvider>,
    );

    rerender(
      <AppServicesProvider services={services}>
        <ResourceProbe load={loader} deps={[2]} />
      </AppServicesProvider>,
    );

    second.resolve('new');
    await waitFor(() => {
      expect(screen.getByTestId('data').textContent).toBe('"new"');
    });

    first.resolve('stale');
    await Promise.resolve();
    await Promise.resolve();
    expect(screen.getByTestId('data').textContent).toBe('"new"');
  });
});
