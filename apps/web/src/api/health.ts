import { z } from 'zod';

/** Same-origin health endpoint served by the Worker (F02 contract). */
export const HEALTH_ENDPOINT = '/api/health';

/** Client-side timeout for one health probe. */
export const HEALTH_TIMEOUT_MS = 5000;

/**
 * Strict schema for `GET /api/health`: exactly `{ status: 'ok', service }`.
 * Unknown fields fail validation instead of being stripped.
 */
export const healthResponseSchema: z.ZodType<{ status: 'ok'; service: string }> = z.strictObject({
  status: z.literal('ok'),
  service: z.string(),
});

/** The only error reasons the client ever reports. */
export type HealthErrorReason = 'timeout' | 'network' | 'bad-status' | 'invalid-response';

/** Result of one health probe. `fetchHealth` resolves to this and never rejects. */
export type HealthResult =
  { state: 'ok'; service: string } | { state: 'error'; reason: HealthErrorReason };

function errorResult(reason: HealthErrorReason): HealthResult {
  return { state: 'error', reason };
}

/**
 * Perform the request and validate the payload. Rejections from `fetch` and
 * body parsing are handled by the caller; this function only resolves with a
 * `HealthResult`.
 */
async function requestHealth(signal: AbortSignal): Promise<HealthResult> {
  const response = await fetch(HEALTH_ENDPOINT, {
    method: 'GET',
    headers: { accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    return errorResult('bad-status');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return errorResult('invalid-response');
  }

  const parsed = healthResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResult('invalid-response');
  }

  return { state: 'ok', service: parsed.data.service };
}

/**
 * Fetch and validate `GET /api/health`.
 *
 * - Never throws and never rejects: every outcome is a `HealthResult`.
 * - Never logs; the response body is never forwarded anywhere.
 * - Enforces `HEALTH_TIMEOUT_MS` with an `AbortController` and a timer that is
 *   cleared on every exit path.
 * - A caller-supplied `signal` aborts the request and resolves to
 *   `{ state: 'error', reason: 'network' }`.
 */
export function fetchHealth(options: { signal?: AbortSignal } = {}): Promise<HealthResult> {
  const callerSignal = options.signal;

  if (callerSignal?.aborted) {
    return Promise.resolve(errorResult('network'));
  }

  const controller = new AbortController();
  let settled = false;
  let timedOut = false;

  const onCallerAbort = (): void => {
    controller.abort();
  };

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, HEALTH_TIMEOUT_MS);

  return new Promise<HealthResult>((resolve) => {
    const settle = (result: HealthResult): void => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      callerSignal?.removeEventListener('abort', onCallerAbort);
      resolve(result);
    };

    // Settling from the abort signal (instead of only relying on the fetch
    // rejection) keeps the timeout deterministic even if a fetch implementation
    // does not reject when its signal aborts.
    controller.signal.addEventListener(
      'abort',
      () => {
        settle(errorResult(timedOut ? 'timeout' : 'network'));
      },
      { once: true },
    );

    callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

    requestHealth(controller.signal).then(
      (result) => {
        settle(result);
      },
      () => {
        settle(errorResult(timedOut ? 'timeout' : 'network'));
      },
    );
  });
}
