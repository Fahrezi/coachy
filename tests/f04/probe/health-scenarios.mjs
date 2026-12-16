/**
 * F04 health-client probe scenarios.
 *
 * Everything here is derived from the feature card (REQ-F04-1..REQ-F04-4,
 * REQ-F04-8) and the plan's health client contract, not from the
 * implementation:
 *   - non-2xx              -> { state: 'error', reason: 'bad-status' }
 *   - rejected fetch       -> 'network'
 *   - non-JSON / mismatch  -> 'invalid-response'
 *   - own 5000 ms timeout  -> 'timeout'   (HEALTH_TIMEOUT_MS, AbortController)
 *   - caller abort         -> 'network'   (no unhandled rejection)
 *   - never throws, never logs, never sends a body, only `/api/health`.
 */
import process from 'node:process';
import * as health from '../../../apps/web/src/api/health';
import { installClock } from './clock.mjs';

const setImmediateReal = globalThis.setImmediate;
const AbortControllerRef = globalThis.AbortController;
const tick = () => new Promise((resolve) => setImmediateReal(resolve));

const OK_BODY = '{"status":"ok","service":"coach-api"}';

function response({ status = 200, body = '', jsonThrows = false } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: '',
    headers: { get: () => null, has: () => false },
    async text() {
      return body;
    },
    async json() {
      if (jsonThrows) throw new SyntaxError('Unexpected token < in JSON at position 0');
      return JSON.parse(body);
    },
  };
}

const abortError = () =>
  Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });

/** A fetch that never settles until the request signal aborts (like real fetch). */
function pendingUntilAbort(record) {
  return new Promise((_resolve, reject) => {
    const { signal } = record;
    if (!signal) return; // no signal -> hang, the guard catches it
    if (signal.aborted) {
      reject(abortError());
      return;
    }
    signal.addEventListener('abort', () => reject(abortError()), { once: true });
  });
}

function resolveWith(options) {
  return () => Promise.resolve(response(options));
}

const SCENARIOS = [
  // happy path
  {
    name: 'ok',
    mockFetch: resolveWith({ status: 200, body: OK_BODY }),
  },
  {
    name: 'ok-empty-service',
    mockFetch: resolveWith({ status: 200, body: '{"status":"ok","service":""}' }),
  },
  {
    name: 'ok-script-service',
    mockFetch: resolveWith({
      status: 200,
      body: JSON.stringify({ status: 'ok', service: '<script>alert(1)</script>' }),
    }),
  },
  {
    name: 'ok-oversized-service',
    mockFetch: resolveWith({
      status: 200,
      body: JSON.stringify({ status: 'ok', service: 'a'.repeat(50_000) }),
    }),
  },

  // schema / body mismatches -> invalid-response
  {
    name: 'missing-service',
    mockFetch: resolveWith({ status: 200, body: '{"status":"ok"}' }),
  },
  {
    name: 'wrong-status-literal',
    mockFetch: resolveWith({ status: 200, body: '{"status":"degraded","service":"coach-api"}' }),
  },
  {
    name: 'extra-field',
    mockFetch: resolveWith({
      status: 200,
      body: '{"status":"ok","service":"coach-api","timestamp":"2026-01-01T00:00:00Z"}',
    }),
  },
  {
    name: 'extra-nested-field',
    mockFetch: resolveWith({
      status: 200,
      body: '{"status":"ok","service":"coach-api","env":{"DB":"coach-app-db"}}',
    }),
  },
  {
    name: 'service-not-string',
    mockFetch: resolveWith({ status: 200, body: '{"status":"ok","service":123}' }),
  },
  {
    name: 'body-json-array',
    mockFetch: resolveWith({ status: 200, body: '["ok"]' }),
  },
  {
    name: 'body-json-null',
    mockFetch: resolveWith({ status: 200, body: 'null' }),
  },
  {
    name: 'body-non-json',
    mockFetch: resolveWith({
      status: 200,
      body: '<!doctype html><html><body>SENTINEL_HTML_BODY</body></html>',
      jsonThrows: true,
    }),
  },
  {
    name: 'body-empty-2xx',
    mockFetch: resolveWith({ status: 200, body: '', jsonThrows: true }),
  },
  {
    name: 'status-204-no-content',
    mockFetch: resolveWith({ status: 204, body: '', jsonThrows: true }),
  },

  // non-2xx -> bad-status
  {
    name: 'status-500',
    mockFetch: resolveWith({ status: 500, body: '{"error":"SENTINEL_RESPONSE_BODY"}' }),
  },
  {
    name: 'status-503',
    mockFetch: resolveWith({ status: 503, body: 'Service Unavailable' }),
  },
  {
    name: 'status-404',
    mockFetch: resolveWith({ status: 404, body: 'Not Found' }),
  },
  {
    name: 'status-401',
    mockFetch: resolveWith({ status: 401, body: '{"error":"unauthorized"}' }),
  },
  {
    name: 'status-302',
    mockFetch: resolveWith({ status: 302, body: '' }),
  },

  // transport failures -> network
  {
    name: 'reject-typeerror',
    mockFetch: () => Promise.reject(new TypeError('Failed to fetch SENTINEL_ERROR_MESSAGE')),
  },
  {
    name: 'reject-string',
    mockFetch: () => Promise.reject('SENTINEL_STRING_REJECTION'),
  },
  {
    name: 'reject-undefined',
    mockFetch: () => Promise.reject(undefined),
  },
  {
    name: 'sync-throw',
    mockFetch: () => {
      throw new TypeError('SENTINEL_SYNC_THROW');
    },
  },

  // own timeout -> timeout (abort-driven; the error name must not matter)
  {
    name: 'timeout',
    mockFetch: (record) =>
      new Promise((_resolve, reject) => {
        const { signal } = record;
        if (!signal) return;
        const fail = () => reject(new Error('SENTINEL_ABORTED_BY_CLIENT'));
        if (signal.aborted) {
          fail();
          return;
        }
        signal.addEventListener('abort', fail, { once: true });
      }),
    drive: async ({ clock }) => {
      await tick();
      clock.fireAll();
      await tick();
    },
  },
  {
    name: 'timeout-abort-rejection',
    mockFetch: (record) => pendingUntilAbort(record),
    drive: async ({ clock }) => {
      await tick();
      clock.fireAll();
      await tick();
    },
  },

  // caller abort -> network
  {
    name: 'caller-abort-pre-aborted',
    callerSignal: 'pre',
    mockFetch: (record) => pendingUntilAbort(record),
  },
  {
    name: 'caller-abort-during',
    callerSignal: 'during',
    mockFetch: (record) => pendingUntilAbort(record),
    drive: async ({ controller }) => {
      await tick();
      controller.abort();
      await tick();
    },
  },
  {
    name: 'caller-abort-after-resolve',
    callerSignal: 'during',
    mockFetch: resolveWith({ status: 200, body: OK_BODY }),
    drive: async ({ controller }) => {
      await tick();
      controller.abort();
      await tick();
    },
  },
];

function schemaChecks(schema) {
  const inputs = [
    ['valid-contract', { status: 'ok', service: 'coach-api' }],
    ['valid-empty-service', { status: 'ok', service: '' }],
    ['valid-script-service', { status: 'ok', service: '<script>alert(1)</script>' }],
    ['valid-unicode-service', { status: 'ok', service: 'coach-api-ünïcødé' }],
    ['valid-long-service', { status: 'ok', service: 'a'.repeat(10_000) }],
    ['missing-service', { status: 'ok' }],
    ['wrong-status-degraded', { status: 'degraded', service: 'coach-api' }],
    ['wrong-status-case', { status: 'OK', service: 'coach-api' }],
    ['wrong-status-number', { status: 200, service: 'coach-api' }],
    ['service-number', { status: 'ok', service: 123 }],
    ['service-null', { status: 'ok', service: null }],
    ['service-object', { status: 'ok', service: { name: 'coach-api' } }],
    ['extra-field', { status: 'ok', service: 'coach-api', timestamp: '2026-01-01T00:00:00Z' }],
    ['extra-nested-field', { status: 'ok', service: 'coach-api', env: { DB: 'x' } }],
    ['empty-object', {}],
    ['array', []],
    ['null', null],
    ['string', 'ok'],
    ['number', 42],
    ['boolean', true],
    [
      'prototype-pollution',
      JSON.parse('{"status":"ok","service":"coach-api","__proto__":{"p":1}}'),
    ],
  ];

  return inputs.map(([label, input]) => {
    if (!schema || typeof schema.safeParse !== 'function') {
      return { label, error: 'schema has no safeParse' };
    }
    try {
      const outcome = schema.safeParse(input);
      return {
        label,
        success: Boolean(outcome?.success),
        parsed: outcome?.success ? JSON.parse(JSON.stringify(outcome.data)) : null,
        issueCount: Array.isArray(outcome?.error?.issues) ? outcome.error.issues.length : null,
      };
    } catch (error) {
      return { label, error: String(error?.message ?? error) };
    }
  });
}

export async function runHealthScenarios() {
  const consoleCalls = [];
  const originals = {};
  for (const level of ['log', 'info', 'warn', 'error', 'debug', 'trace']) {
    originals[level] = globalThis.console[level];
    globalThis.console[level] = (...args) => {
      consoleCalls.push(`${level}:${args.map((value) => String(value)).join(' ')}`);
    };
  }

  const unhandled = [];
  const onProblem = (value) => {
    unhandled.push(String(value?.message ?? value));
  };
  process.on('unhandledRejection', onProblem);
  process.on('uncaughtException', onProblem);

  const report = {
    exports: {
      keys: Object.keys(health).sort(),
      healthEndpoint: typeof health.HEALTH_ENDPOINT === 'undefined' ? null : health.HEALTH_ENDPOINT,
      healthTimeoutMs:
        typeof health.HEALTH_TIMEOUT_MS === 'undefined' ? null : health.HEALTH_TIMEOUT_MS,
      fetchHealthType: typeof health.fetchHealth,
      schemaType: typeof health.healthResponseSchema,
      schemaHasSafeParse: typeof health.healthResponseSchema?.safeParse === 'function',
    },
    schema: schemaChecks(health.healthResponseSchema),
    scenarios: [],
    consoleCalls,
    unhandled,
  };

  try {
    for (const spec of SCENARIOS) {
      const clock = installClock({ minDelay: spec.minDelay ?? 0 });
      const calls = [];
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (url, init) => {
        const record = {
          url: String(url),
          method: init?.method ?? null,
          hasBody: init?.body !== undefined && init?.body !== null,
          body: init?.body == null ? null : String(init.body).slice(0, 200),
          headers: init?.headers ? Object.keys(init.headers) : null,
          credentials: init?.credentials ?? null,
          signal: init?.signal ?? null,
          signalPresent: Boolean(init?.signal),
        };
        calls.push(record);
        return spec.mockFetch(record, clock, calls.length);
      };

      const consoleStart = consoleCalls.length;
      const unhandledStart = unhandled.length;

      let controller = null;
      let options;
      if (spec.callerSignal === 'pre') {
        controller = new AbortControllerRef();
        controller.abort();
        options = { signal: controller.signal };
      } else if (spec.callerSignal === 'during') {
        controller = new AbortControllerRef();
        options = { signal: controller.signal };
      }

      let syncThrow = null;
      let promise = null;
      try {
        promise = health.fetchHealth(options);
      } catch (error) {
        syncThrow = String(error?.message ?? error);
      }

      let result = null;
      let rejected = null;
      let hung = false;
      let notAPromise = false;

      if (!syncThrow) {
        if (!promise || typeof promise.then !== 'function') {
          notAPromise = true;
        } else {
          const settled = promise.then(
            (value) => ({ ok: true, value }),
            (error) => ({ ok: false, error: String(error?.message ?? error) }),
          );
          if (spec.drive) {
            await spec.drive({ clock, tick, controller, calls });
          }
          let guardTimer;
          const guard = new Promise((resolve) => {
            guardTimer = clock.real.setTimeout(() => resolve({ guard: true }), spec.guardMs ?? 500);
          });
          const outcome = await Promise.race([settled, guard]);
          clock.real.clearTimeout(guardTimer);
          if (outcome.guard) {
            hung = true;
          } else if (outcome.ok) {
            result = outcome.value;
          } else {
            rejected = outcome.error;
          }
        }
      }

      await tick();
      await tick();

      report.scenarios.push({
        name: spec.name,
        syncThrow,
        notAPromise,
        rejected,
        hung,
        result: result === null || result === undefined ? null : JSON.parse(JSON.stringify(result)),
        resultKeys: result && typeof result === 'object' ? Object.keys(result).sort() : null,
        calls: calls.map((record) => ({
          url: record.url,
          method: record.method,
          hasBody: record.hasBody,
          body: record.body,
          headers: record.headers,
          credentials: record.credentials,
          signalPresent: record.signalPresent,
          signalAborted: record.signal ? Boolean(record.signal.aborted) : null,
        })),
        callCount: calls.length,
        timers: clock.summary(),
        consoleCalls: consoleCalls.slice(consoleStart),
        unhandled: unhandled.slice(unhandledStart),
      });

      clock.restore();
      globalThis.fetch = originalFetch;
    }

    await tick();
    await tick();
  } finally {
    for (const level of Object.keys(originals)) {
      globalThis.console[level] = originals[level];
    }
    process.off('unhandledRejection', onProblem);
    process.off('uncaughtException', onProblem);
  }

  return report;
}
