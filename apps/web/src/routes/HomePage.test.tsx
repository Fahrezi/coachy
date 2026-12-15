import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HEALTH_ENDPOINT, HEALTH_TIMEOUT_MS } from '../api/health';
import HomePage from './HomePage';

type FetchMock = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function stubFetch(implementation: FetchMock) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function statusText(): string {
  return screen.getByRole('status').textContent ?? '';
}

async function waitForStatus(expected: string): Promise<void> {
  await waitFor(() => {
    expect(statusText()).toBe(expected);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('HomePage health status — happy path and pending state', () => {
  it('AC-F04-1: renders API: ok and the service value for a valid response', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    render(<HomePage />);

    await waitForStatus('API: ok coach-api');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(HEALTH_ENDPOINT);
    expect(screen.getAllByRole('heading', { level: 1 }).map((node) => node.textContent)).toEqual([
      'Home',
    ]);
  });

  it('AC-F04-2: renders Checking API… while the request is pending', () => {
    const pending = deferred<Response>();
    stubFetch(() => pending.promise);

    render(<HomePage />);

    expect(statusText()).toBe('Checking API…');
    expect(screen.queryByText(/API: ok/)).toBeNull();
    expect(screen.queryByText(/API: unreachable/)).toBeNull();
  });

  it('AC-F04-2: switches from Checking API… to API: ok when the response arrives', async () => {
    const pending = deferred<Response>();
    stubFetch(() => pending.promise);

    render(<HomePage />);
    expect(statusText()).toBe('Checking API…');

    pending.resolve(jsonResponse({ status: 'ok', service: 'coach-api' }));

    await waitForStatus('API: ok coach-api');
  });

  it('boundary: an empty service renders API: ok with no visible value', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: '' }));

    const { container } = render(<HomePage />);

    await waitForStatus('API: ok');
    expect(container.textContent).not.toContain('coach-api');
  });

  it('renders the status block without inline styles or fixed widths', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    render(<HomePage />);
    await waitForStatus('API: ok coach-api');

    const status = screen.getByRole('status');
    expect(status.getAttribute('style')).toBeNull();
    expect(status.className).not.toMatch(/\b(?:min-|max-)?w-\[/);
  });
});

describe('HomePage health status — error states', () => {
  it('AC-F04-3: non-2xx renders API: unreachable (bad-status)', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }, 500));

    const { container } = render(<HomePage />);

    await waitForStatus('API: unreachable (bad-status)');
    expect(container.textContent).not.toContain('coach-api');
  });

  it('AC-F04-3: 503 renders API: unreachable (bad-status)', async () => {
    stubFetch(async () => jsonResponse({ message: 'upstream down' }, 503));

    render(<HomePage />);

    await waitForStatus('API: unreachable (bad-status)');
    expect(screen.getByRole('status').textContent).not.toContain('upstream down');
  });

  it('AC-F04-4: a rejected fetch renders API: unreachable (network)', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch');
    });

    const { container } = render(<HomePage />);

    await waitForStatus('API: unreachable (network)');
    expect(container.textContent).not.toContain('Failed to fetch');
  });

  it('AC-F04-4: raw error text is never surfaced', async () => {
    stubFetch(async () => {
      throw new Error('ECONNREFUSED 127.0.0.1:8787');
    });

    const { container } = render(<HomePage />);

    await waitForStatus('API: unreachable (network)');
    expect(container.textContent).not.toContain('ECONNREFUSED');
    expect(container.textContent).not.toContain('8787');
  });

  const invalidResponses: readonly (readonly [string, FetchMock])[] = [
    ['malformed JSON', async () => new Response('{not json', { status: 200 })],
    ['missing service', async () => jsonResponse({ status: 'ok' })],
    [
      'wrong status literal',
      async () => jsonResponse({ status: 'degraded', service: 'coach-api' }),
    ],
    [
      'extra field',
      async () => jsonResponse({ status: 'ok', service: 'coach-api', secret: 'TOP-SECRET' }),
    ],
  ];

  it.each(invalidResponses)(
    'AC-F04-6: %s renders API: unreachable (invalid-response)',
    async (_name, response) => {
      stubFetch(response);

      const { container } = render(<HomePage />);

      await waitForStatus('API: unreachable (invalid-response)');
      expect(container.textContent).not.toContain('TOP-SECRET');
      expect(container.textContent).not.toContain('coach-api');
      expect(container.textContent).not.toContain('degraded');
    },
  );

  it('only the four contract reason codes ever appear in the error text', async () => {
    stubFetch(async () => jsonResponse({ anything: true }, 500));

    const { container } = render(<HomePage />);

    await waitForStatus('API: unreachable (bad-status)');
    expect(container.textContent).toMatch(
      /API: unreachable \((?:timeout|network|bad-status|invalid-response)\)/,
    );
  });
});

describe('HomePage health status — timeout and unmount (AC-F04-5, AC-F04-10)', () => {
  it('AC-F04-5: shows timeout after 5000 ms and resolves without rejecting', async () => {
    vi.useFakeTimers();
    stubFetch(() => new Promise<Response>(() => {}));

    render(<HomePage />);
    expect(statusText()).toBe('Checking API…');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS - 1);
    });
    expect(statusText()).toBe('Checking API…');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(statusText()).toBe('API: unreachable (timeout)');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('AC-F04-10: unmount aborts the in-flight request, clears the timer and never warns', async () => {
    vi.useFakeTimers();
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    let requestSignal: AbortSignal | undefined;
    stubFetch(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          requestSignal = init?.signal ?? undefined;
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }),
    );

    const { unmount } = render(<HomePage />);
    expect(statusText()).toBe('Checking API…');
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(requestSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS * 2);

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('an abandoned request does not update the page after unmount', async () => {
    const pending = deferred<Response>();
    stubFetch(() => pending.promise);

    const { container, unmount } = render(<HomePage />);
    unmount();

    pending.resolve(jsonResponse({ status: 'ok', service: 'coach-api' }));
    await Promise.resolve();
    await Promise.resolve();

    expect(container.textContent).toBe('');
  });
});

describe('HomePage health status — security, XSS and console hygiene', () => {
  it.each([
    ['<script>alert(1)</script>', 'script'],
    ['<img src=x onerror=alert(1)>', 'img'],
    ['<b>bold</b>', 'b'],
  ])('AC-F04-7: renders the payload %s as literal text, not HTML', async (payload, tag) => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: payload }));

    const { container } = render(<HomePage />);

    await waitForStatus(`API: ok ${payload}`);
    expect(container.querySelector(tag)).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
  });

  it('strips control characters from the service value', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach\u0000-\u001bapi\n' }));

    render(<HomePage />);

    await waitForStatus('API: ok coach-api');
  });

  it('caps an oversized service value', async () => {
    const oversized = 'a'.repeat(300);
    stubFetch(async () => jsonResponse({ status: 'ok', service: oversized }));

    render(<HomePage />);

    await waitFor(() => {
      expect(statusText()).toBe(`API: ok ${'a'.repeat(200)}…`);
    });
  });

  it('AC-F04-8: never writes to the console while fetching, settling or rerendering', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));
    render(<HomePage />);
    await waitForStatus('API: ok coach-api');
    cleanup();

    stubFetch(async () => {
      throw new Error('offline');
    });
    render(<HomePage />);
    await waitForStatus('API: unreachable (network)');
    cleanup();

    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }, 500));
    render(<HomePage />);
    await waitForStatus('API: unreachable (bad-status)');

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('only requests the same-origin health endpoint, once, with no request body', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    render(<HomePage />);
    await waitForStatus('API: ok coach-api');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [input, init] = fetchMock.mock.calls[0] ?? [];
    expect(input).toBe('/api/health');
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
  });
});
