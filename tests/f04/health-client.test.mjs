/**
 * F04 — Health client acceptance tests (REQ-F04-1..REQ-F04-4, REQ-F04-8).
 *
 * Executes the real `apps/web/src/api/health.ts` with mocked `fetch`
 * responses and a controlled clock (tests/f04/probe/). Contract under test,
 * from the feature card and plan.md §Health client contract:
 *   non-2xx -> bad-status | rejected fetch -> network
 *   non-JSON / schema mismatch -> invalid-response | own 5000 ms timeout -> timeout
 *   caller abort -> network | never throws | never logs | only `/api/health`,
 *   never with a request body.
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { runHealthProbe } from './helpers.mjs';

const REASONS = ['timeout', 'network', 'bad-status', 'invalid-response'];
const HEALTH_ENDPOINT = '/api/health';
const HEALTH_TIMEOUT_MS = 5000;

let probe;
let scenarios;

function scenario(name) {
  const facts = scenarios.get(name);
  assert.ok(facts, `health probe did not produce scenario "${name}"`);
  return facts;
}

function assertNoThrow(name) {
  const facts = scenario(name);
  assert.equal(
    facts.syncThrow,
    null,
    `${name}: fetchHealth threw synchronously: ${facts.syncThrow}`,
  );
  assert.equal(facts.rejected, null, `${name}: fetchHealth rejected: ${facts.rejected}`);
  assert.equal(facts.hung, false, `${name}: fetchHealth never settled`);
  assert.notEqual(facts.result, null, `${name}: fetchHealth resolved to ${facts.result}`);
}

function expectError(name, reason) {
  assertNoThrow(name);
  const facts = scenario(name);
  assert.deepEqual(
    facts.result,
    { state: 'error', reason },
    `${name}: expected { state: 'error', reason: '${reason}' }`,
  );
  assert.deepEqual(
    facts.resultKeys,
    ['reason', 'state'],
    `${name}: error result must have exactly state and reason`,
  );
}

function expectOk(name, service) {
  assertNoThrow(name);
  const facts = scenario(name);
  assert.deepEqual(facts.result, { state: 'ok', service }, `${name}: expected an ok result`);
  assert.deepEqual(
    facts.resultKeys,
    ['service', 'state'],
    `${name}: ok result must have exactly state and service`,
  );
}

describe('REQ-F04-1 health client contract surface', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('exports HEALTH_ENDPOINT as the relative same-origin path /api/health', () => {
    assert.equal(probe.report.exports.healthEndpoint, HEALTH_ENDPOINT);
    assert.equal(
      /^https?:\/\//i.test(String(probe.report.exports.healthEndpoint)),
      false,
      'HEALTH_ENDPOINT must be relative (no origin)',
    );
  });

  it('exports HEALTH_TIMEOUT_MS = 5000 (REQ-F04-3)', () => {
    assert.equal(probe.report.exports.healthTimeoutMs, HEALTH_TIMEOUT_MS);
    assert.equal(typeof probe.report.exports.healthTimeoutMs, 'number');
  });

  it('exports fetchHealth as a function and healthResponseSchema as a zod schema', () => {
    assert.equal(probe.report.exports.fetchHealthType, 'function');
    assert.equal(probe.report.exports.schemaHasSafeParse, true);
  });
});

describe('REQ-F04-2 mapping: happy path and ok boundaries', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('valid { status: "ok", service: "coach-api" } resolves to the ok state', () => {
    expectOk('ok', 'coach-api');
  });

  it('boundary: an empty service string is a valid ok result', () => {
    expectOk('ok-empty-service', '');
  });

  it('boundary: a script payload in service is preserved verbatim for React to escape', () => {
    expectOk('ok-script-service', '<script>alert(1)</script>');
  });

  it('boundary: an oversized service string is not truncated and does not throw', () => {
    const facts = scenario('ok-oversized-service');
    assertNoThrow('ok-oversized-service');
    assert.equal(facts.result.state, 'ok');
    assert.equal(facts.result.service.length, 50_000);
  });
});

describe('REQ-F04-2 mapping: non-2xx -> bad-status', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('HTTP 500 -> { state: "error", reason: "bad-status" }', () => {
    expectError('status-500', 'bad-status');
  });

  it('HTTP 503, 404, 401 and 302 all map to bad-status', () => {
    for (const name of ['status-503', 'status-404', 'status-401', 'status-302']) {
      expectError(name, 'bad-status');
    }
  });

  it('the response body of a bad-status reply never reaches the result', () => {
    const facts = scenario('status-500');
    assert.equal(
      JSON.stringify(facts.result),
      '{"state":"error","reason":"bad-status"}',
      'only the state and reason codes may be reported',
    );
    assert.equal(JSON.stringify(facts.result).includes('SENTINEL_RESPONSE_BODY'), false);
  });
});

describe('REQ-F04-2 mapping: invalid payloads -> invalid-response', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('missing service, wrong status literal and non-string service -> invalid-response', () => {
    for (const name of ['missing-service', 'wrong-status-literal', 'service-not-string']) {
      expectError(name, 'invalid-response');
    }
  });

  it('extra unknown fields are rejected (no passthrough) -> invalid-response', () => {
    expectError('extra-field', 'invalid-response');
    expectError('extra-nested-field', 'invalid-response');
  });

  it('non-object JSON bodies (array, null) -> invalid-response', () => {
    expectError('body-json-array', 'invalid-response');
    expectError('body-json-null', 'invalid-response');
  });

  it('non-JSON body and empty 2xx body -> invalid-response', () => {
    expectError('body-non-json', 'invalid-response');
    expectError('body-empty-2xx', 'invalid-response');
  });

  it('boundary: a 2xx reply without JSON (204) is not reported as bad-status', () => {
    expectError('status-204-no-content', 'invalid-response');
  });
});

describe('REQ-F04-2 mapping: transport failures -> network', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('rejected fetch (offline TypeError) -> network and never throws', () => {
    expectError('reject-typeerror', 'network');
  });

  it('rejected fetch with a non-Error value -> network and never throws', () => {
    expectError('reject-string', 'network');
    expectError('reject-undefined', 'network');
  });

  it('a synchronous throw from fetch never escapes fetchHealth', () => {
    const facts = scenario('sync-throw');
    assert.equal(facts.syncThrow, null, 'fetchHealth must not throw synchronously');
    assert.equal(facts.rejected, null, 'fetchHealth must not reject');
    assert.equal(facts.hung, false, 'fetchHealth must settle even when fetch throws');
    assert.equal(facts.result?.state, 'error');
    assert.ok(
      REASONS.includes(facts.result?.reason),
      `reason must be one of the four contract codes, got ${facts.result?.reason}`,
    );
  });

  it('raw error text is never surfaced in the result', () => {
    const serialized = JSON.stringify(scenario('reject-typeerror').result);
    assert.equal(serialized.includes('SENTINEL_ERROR_MESSAGE'), false);
    assert.equal(serialized.includes('Failed to fetch'), false);
    const syncSerialized = JSON.stringify(scenario('sync-throw').result);
    assert.equal(syncSerialized.includes('SENTINEL_SYNC_THROW'), false);
  });
});

describe('REQ-F04-3 own timeout -> timeout (5000 ms, AbortController, timer cleared)', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('the client timer fires timeout when the request outlives it', () => {
    expectError('timeout', 'timeout');
    expectError('timeout-abort-rejection', 'timeout');
  });

  it('the timeout uses a 5000 ms timer and aborts the in-flight request', () => {
    const facts = scenario('timeout');
    assert.equal(facts.callCount, 1, 'the timeout scenario must have issued one request');
    assert.equal(facts.timers.created, 1, `expected one health timer, got ${facts.timers.created}`);
    assert.deepEqual(facts.timers.delays, [HEALTH_TIMEOUT_MS], 'health timeout delay must be 5000');
    assert.equal(facts.calls[0].signalPresent, true, 'the request must carry an abort signal');
    assert.equal(facts.calls[0].signalAborted, true, 'the health timer must abort the request');
  });

  it('the timeout decision does not depend on the abort error name', () => {
    const facts = scenario('timeout');
    assert.equal(facts.result.reason, 'timeout');
    assert.equal(
      JSON.stringify(facts.result).includes('SENTINEL_ABORTED_BY_CLIENT'),
      false,
      'the abort error message must never reach the result',
    );
  });
});

describe('REQ-F04-2 caller abort -> network without unhandled rejection', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('an already-aborted caller signal resolves to network', () => {
    expectError('caller-abort-pre-aborted', 'network');
  });

  it('aborting a caller signal mid-flight resolves to network', () => {
    expectError('caller-abort-during', 'network');
    assert.equal(scenario('caller-abort-during').calls[0].signalAborted, true);
  });

  it('aborting after the request settled leaves the ok result intact', () => {
    expectOk('caller-abort-after-resolve', 'coach-api');
  });

  it('no scenario produces an unhandled rejection or uncaught exception', () => {
    assert.deepEqual(probe.report.unhandled, [], 'unhandled rejection during health scenarios');
    for (const entry of probe.report.scenarios) {
      assert.deepEqual(
        entry.unhandled,
        [],
        `scenario ${entry.name} produced an unhandled rejection`,
      );
    }
  });
});

describe('REQ-F04-4 no console output while fetching', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('no console.* call in any scenario', () => {
    assert.deepEqual(probe.report.consoleCalls, [], 'health client logged to the console');
    for (const entry of probe.report.scenarios) {
      assert.deepEqual(entry.consoleCalls, [], `scenario ${entry.name} logged to the console`);
    }
  });
});

describe('privacy and robustness invariants across every scenario', () => {
  before(() => {
    probe = runHealthProbe();
    scenarios = new Map(probe.report.scenarios.map((entry) => [entry.name, entry]));
  });

  it('only the relative /api/health endpoint is requested, at most once per call', () => {
    for (const entry of probe.report.scenarios) {
      assert.ok(
        entry.callCount <= 1,
        `scenario ${entry.name} issued ${entry.callCount} requests (retries are out of scope)`,
      );
      for (const call of entry.calls) {
        assert.equal(call.url, HEALTH_ENDPOINT, `scenario ${entry.name} requested ${call.url}`);
        assert.equal(
          /^https?:\/\//i.test(call.url),
          false,
          `scenario ${entry.name} requested an absolute URL: ${call.url}`,
        );
      }
    }
  });

  it('no request body, no auth header and no cross-origin credentials are sent', () => {
    const calls = probe.report.scenarios.flatMap((entry) =>
      entry.calls.map((call) => ({ scenario: entry.name, ...call })),
    );
    assert.ok(calls.length > 0, 'expected recorded requests');
    for (const call of calls) {
      assert.equal(call.hasBody, false, `${call.scenario}: request must not send a body`);
      assert.equal(call.body, null, `${call.scenario}: request body was set`);
      assert.notEqual(call.credentials, 'include', `${call.scenario}: credentials: include`);
      const headers = (call.headers ?? []).map((name) => String(name).toLowerCase());
      assert.equal(
        headers.some((name) => name === 'authorization' || name === 'cookie'),
        false,
        `${call.scenario}: request must not carry auth headers (${JSON.stringify(call.headers)})`,
      );
    }
  });

  it('every request carries an abort signal so the 5 s timeout can interrupt it', () => {
    for (const entry of probe.report.scenarios) {
      for (const call of entry.calls) {
        assert.equal(
          call.signalPresent,
          true,
          `scenario ${entry.name} issued a request without an abort signal`,
        );
      }
    }
  });

  it('no timer leaks: every health timer is either fired or cleared', () => {
    for (const entry of probe.report.scenarios) {
      assert.equal(
        entry.timers.leaked,
        0,
        `scenario ${entry.name} leaked ${entry.timers.leaked} timer(s)`,
      );
      assert.ok(
        entry.timers.cleared + entry.timers.fired >= entry.timers.created,
        `scenario ${entry.name}: created=${entry.timers.created} cleared=${entry.timers.cleared} fired=${entry.timers.fired}`,
      );
    }
  });

  it('every created timer uses the 5000 ms contract delay', () => {
    for (const entry of probe.report.scenarios) {
      for (const delay of entry.timers.delays) {
        assert.equal(
          delay,
          HEALTH_TIMEOUT_MS,
          `scenario ${entry.name} created a ${delay} ms timer`,
        );
      }
    }
  });

  it('every error result uses one of the four contract reason codes', () => {
    let checked = 0;
    for (const entry of probe.report.scenarios) {
      if (entry.result?.state !== 'error') continue;
      checked += 1;
      assert.ok(
        REASONS.includes(entry.result.reason),
        `scenario ${entry.name} produced reason "${entry.result.reason}"`,
      );
    }
    assert.ok(checked >= 15, `expected many error scenarios, checked ${checked}`);
  });

  it('fetchHealth never throws and always settles with a HealthResult', () => {
    for (const entry of probe.report.scenarios) {
      assert.equal(entry.syncThrow, null, `${entry.name}: synchronous throw`);
      assert.equal(entry.rejected, null, `${entry.name}: promise rejection`);
      assert.equal(entry.hung, false, `${entry.name}: never settled`);
      assert.ok(entry.result, `${entry.name}: no result`);
      assert.ok(
        ['ok', 'error'].includes(entry.result.state),
        `${entry.name}: state "${entry.result.state}"`,
      );
    }
  });
});
