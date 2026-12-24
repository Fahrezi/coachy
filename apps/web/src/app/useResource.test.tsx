import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import { AppServicesProvider, type AppServices } from './services';
import { useResource } from './useResource';

const NOW = '2026-12-06T05:00:00.000Z';

function fakeServices(): AppServices {
  return {
    adapter: {} as unknown as StorageAdapter,
    now: () => NOW,
    timeZone: 'Asia/Jakarta',
  };
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function Probe({
  load,
  deps = [],
}: {
  readonly load: (services: AppServices) => Promise<unknown>;
  readonly deps?: readonly unknown[];
}): ReactElement {
  const resource = useResource<unknown>(load, [...deps]);

  return (
    <div>
      <span data-testid="status">{resource.status}</span>
      <span data-testid="data">{JSON.stringify(resource.data)}</span>
      <button type="button" onClick={resource.reload}>
        reload
      </button>
    </div>
  );
}

function renderProbe(load: (services: AppServices) => Promise<unknown>, deps?: readonly unknown[]) {
  return render(
    <AppServicesProvider services={fakeServices()}>
      <Probe load={load} deps={deps} />
    </AppServicesProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('useResource lifecycle (REQ-F01-3)', () => {
  it('starts loading and becomes ready with the loaded data and injected services', async () => {
    const load = vi.fn(async (services: AppServices) => [`zone:${services.timeZone}`]);

    renderProbe(load);

    expect(screen.getByTestId('status').textContent).toBe('loading');
    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('ready');
    });
    expect(screen.getByTestId('data').textContent).toBe('["zone:Asia/Jakarta"]');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['empty array', []],
    ['null', null],
    ['undefined', undefined],
  ])('reports empty for a %s result', async (_name, value) => {
    renderProbe(async () => value);

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('empty');
    });
  });

  it('reports error without exposing the error and recovers on reload', async () => {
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
  });

  it('reload re-runs the loader after a ready result', async () => {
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
});

describe('useResource cancellation (REQ-F01-3)', () => {
  it('never writes state or logs when the loader resolves after unmount', async () => {
    const pending = deferred<string>();
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { unmount } = renderProbe(() => pending.promise);

    unmount();
    pending.resolve('late');
    await Promise.resolve();
    await Promise.resolve();

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('never writes state when the loader rejects after unmount', async () => {
    const pending = deferred<string>();
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { unmount } = renderProbe(() => pending.promise);

    unmount();
    pending.reject(new Error('late failure'));
    await Promise.resolve();
    await Promise.resolve();

    for (const spy of consoleSpies) {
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
    const { rerender } = renderProbe(loader, [1]);

    rerender(
      <AppServicesProvider services={fakeServices()}>
        <Probe load={loader} deps={[2]} />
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
