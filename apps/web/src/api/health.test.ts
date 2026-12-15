import { afterEach, describe, expect, it, vi } from 'vitest';

import { HEALTH_ENDPOINT, HEALTH_TIMEOUT_MS, fetchHealth, healthResponseSchema } from './health';
import type { HealthResult } from './health';

type FetchArgs = [input: RequestInfo | URL, init?: RequestInit];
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

function captureArgs(fetchMock: ReturnType<typeof stubFetch>): FetchArgs {
  const firstCall = fetchMock.mock.calls[0];
  expect(firstCall).toBeDefined();
  return firstCall as FetchArgs;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('health client contract (REQ-F04-1, REQ-F04-3)', () => {
  it('exports the endpoint and the 5000 ms timeout', () => {
    expect(HEALTH_ENDPOINT).toBe('/api/health');
    expect(HEALTH_TIMEOUT_MS).toBe(5000);
  });

  it('schema accepts the contract payload', () => {
    const parsed = healthResponseSchema.safeParse({ status: 'ok', service: 'coach-api' });

    expect(parsed.success).toBe(true);
    expect(parsed.data).toStrictEqual({ status: 'ok', service: 'coach-api' });
  });

  it('schema accepts an empty service string', () => {
    expect(healthResponseSchema.safeParse({ status: 'ok', service: '' }).success).toBe(true);
  });

  it.each([
    ['wrong status literal', { status: 'degraded', service: 'coach-api' }],
    ['missing service', { status: 'ok' }],
    ['wrong service type', { status: 'ok', service: 42 }],
    ['extra unknown field', { status: 'ok', service: 'coach-api', build: 'dev' }],
    ['empty object', {}],
    ['null', null],
    ['array', [{ status: 'ok', service: 'coach-api' }]],
    ['plain string', 'ok'],
  ])('schema rejects %s (strict, no passthrough)', (_name, payload) => {
    expect(healthResponseSchema.safeParse(payload).success).toBe(false);
  });
});

describe('fetchHealth happy path', () => {
  it('resolves { state: ok, service } for a valid 200 response', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    await expect(fetchHealth()).resolves.toStrictEqual({ state: 'ok', service: 'coach-api' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('requests only the relative same-origin endpoint with a body-less GET', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    await fetchHealth();

    const [input, init] = captureArgs(fetchMock);
    expect(input).toBe('/api/health');
    expect(String(input).startsWith('/')).toBe(true);
    expect(String(input)).not.toContain('//');
    expect(init?.method).toBe('GET');
    expect(init?.body).toBeUndefined();
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('keeps an empty service value as an ok result with an empty string', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: '' }));

    await expect(fetchHealth()).resolves.toStrictEqual({ state: 'ok', service: '' });
  });

  it('returns a script payload inside service verbatim as data (no parsing, no execution)', async () => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: '<script>alert(1)</script>' }));

    await expect(fetchHealth()).resolves.toStrictEqual({
      state: 'ok',
      service: '<script>alert(1)</script>',
    });
  });

  it('leaves no pending timer once the request settles', async () => {
    vi.useFakeTimers();
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    const result = fetchHealth();
    await vi.advanceTimersByTimeAsync(0);

    await expect(result).resolves.toStrictEqual({ state: 'ok', service: 'coach-api' });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('fetchHealth failure mapping (REQ-F04-2)', () => {
  it.each([500, 503, 404, 302])('maps HTTP %i to bad-status', async (status) => {
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }, status));

    await expect(fetchHealth()).resolves.toStrictEqual({
      state: 'error',
      reason: 'bad-status',
    });
  });

  it('maps a rejected fetch to network', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch');
    });

    await expect(fetchHealth()).resolves.toStrictEqual({ state: 'error', reason: 'network' });
  });

  it('maps a non-Error fetch rejection to network', async () => {
    stubFetch(() => Promise.reject('offline'));

    await expect(fetchHealth()).resolves.toStrictEqual({ state: 'error', reason: 'network' });
  });

  it('maps a fetch that throws synchronously to network and never throws', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('sync explosion');
      }),
    );

    await expect(fetchHealth()).resolves.toStrictEqual({ state: 'error', reason: 'network' });
  });

  it('maps a non-JSON body to invalid-response', async () => {
    stubFetch(async () => new Response('<html>not json</html>', { status: 200 }));

    await expect(fetchHealth()).resolves.toStrictEqual({
      state: 'error',
      reason: 'invalid-response',
    });
  });

  it('maps an empty body to invalid-response', async () => {
    stubFetch(async () => new Response('', { status: 200 }));

    await expect(fetchHealth()).resolves.toStrictEqual({
      state: 'error',
      reason: 'invalid-response',
    });
  });

  it.each([
    ['wrong status literal', { status: 'degraded', service: 'coach-api' }],
    ['missing service', { status: 'ok' }],
    ['extra unknown field', { status: 'ok', service: 'coach-api', note: 'TOKEN-SECRET' }],
    ['array payload', []],
    ['string payload', 'ok'],
  ])('maps a schema mismatch (%s) to invalid-response', async (_name, payload) => {
    stubFetch(async () => jsonResponse(payload));

    await expect(fetchHealth()).resolves.toStrictEqual({
      state: 'error',
      reason: 'invalid-response',
    });
  });
});

describe('fetchHealth timeout (REQ-F04-3, AC-F04-5)', () => {
  it('resolves timeout at exactly 5000 ms when the response never arrives', async () => {
    vi.useFakeTimers();
    let requestSignal: AbortSignal | undefined;
    stubFetch((_input, init) => {
      requestSignal = init?.signal ?? undefined;
      return new Promise<Response>(() => {});
    });

    let settledValue: HealthResult | undefined;
    const pending = fetchHealth().then((value) => {
      settledValue = value;
      return value;
    });

    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS - 1);
    expect(settledValue).toBeUndefined();
    expect(requestSignal?.aborted).toBe(false);
    expect(vi.getTimerCount()).toBe(1);

    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toStrictEqual({ state: 'error', reason: 'timeout' });
    expect(settledValue).toStrictEqual({ state: 'error', reason: 'timeout' });
    expect(requestSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resolves timeout when the abort makes fetch reject with AbortError', async () => {
    vi.useFakeTimers();
    stubFetch(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }),
    );

    const pending = fetchHealth();
    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS);

    await expect(pending).resolves.toStrictEqual({ state: 'error', reason: 'timeout' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resolves timeout when headers arrive but the body never completes', async () => {
    vi.useFakeTimers();
    const hangingResponse = {
      ok: true,
      status: 200,
      json: () => new Promise<unknown>(() => {}),
    } as unknown as Response;
    stubFetch(async () => hangingResponse);

    const pending = fetchHealth();
    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS);

    await expect(pending).resolves.toStrictEqual({ state: 'error', reason: 'timeout' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not time out after the response already resolved', async () => {
    vi.useFakeTimers();
    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));

    const pending = fetchHealth();
    await vi.advanceTimersByTimeAsync(0);
    await expect(pending).resolves.toStrictEqual({ state: 'ok', service: 'coach-api' });

    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS * 2);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('fetchHealth caller abort (REQ-F04-2, AC-F04-10)', () => {
  it('resolves network when the caller aborts in flight and clears the timer', async () => {
    vi.useFakeTimers();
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

    const caller = new AbortController();
    const pending = fetchHealth({ signal: caller.signal });
    caller.abort();

    await expect(pending).resolves.toStrictEqual({ state: 'error', reason: 'network' });
    expect(requestSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resolves network when the caller aborts after a response is already in flight', async () => {
    vi.useFakeTimers();
    stubFetch((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        });
      });
    });

    const caller = new AbortController();
    const pending = fetchHealth({ signal: caller.signal });
    await vi.advanceTimersByTimeAsync(1000);
    caller.abort();

    await expect(pending).resolves.toStrictEqual({ state: 'error', reason: 'network' });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('resolves network without issuing a request when the caller signal is already aborted', async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));
    const caller = new AbortController();
    caller.abort();

    await expect(fetchHealth({ signal: caller.signal })).resolves.toStrictEqual({
      state: 'error',
      reason: 'network',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('fetchHealth privacy and hygiene (REQ-F04-4, REQ-F04-8)', () => {
  it('never writes to the console on any outcome', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }));
    await fetchHealth();

    stubFetch(async () => {
      throw new Error('offline');
    });
    await fetchHealth();

    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api', token: 'SECRET' }));
    await fetchHealth();

    stubFetch(async () => jsonResponse({ status: 'ok', service: 'coach-api' }, 500));
    await fetchHealth();

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
