/**
 * F04 — `healthResponseSchema` contract (REQ-F04-1, AGENTS.md "validate all
 * external input with zod", AC-F04-6).
 *
 * The schema is a zod object `{ status: z.literal('ok'), service: z.string() }`
 * with **no passthrough fields**, so an unknown field in the API reply is a
 * schema mismatch, not an accepted payload.
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { runHealthProbe } from './helpers.mjs';

let checks;

function check(label) {
  const found = checks.get(label);
  assert.ok(found, `health probe did not run schema check "${label}"`);
  assert.equal(found.error, undefined, `schema check "${label}" threw: ${found.error}`);
  return found;
}

function expectValid(label) {
  const result = check(label);
  assert.equal(result.success, true, `"${label}" must be accepted by the schema`);
  return result;
}

function expectInvalid(label) {
  const result = check(label);
  assert.equal(result.success, false, `"${label}" must be rejected by the schema`);
  assert.ok(
    result.issueCount === null || result.issueCount >= 1,
    `"${label}" rejection must report at least one zod issue`,
  );
}

describe('healthResponseSchema (REQ-F04-1, AC-F04-6)', () => {
  before(() => {
    const probe = runHealthProbe();
    assert.equal(
      probe.report.exports.schemaHasSafeParse,
      true,
      'healthResponseSchema must be a zod schema',
    );
    checks = new Map(probe.report.schema.map((entry) => [entry.label, entry]));
  });

  it('accepts the API contract payload and keeps only status and service', () => {
    const result = expectValid('valid-contract');
    assert.deepEqual(result.parsed, { status: 'ok', service: 'coach-api' });
    assert.deepEqual(Object.keys(result.parsed).sort(), ['service', 'status']);
  });

  it('boundaries: empty, unicode, script and 10k services are all valid strings', () => {
    expectValid('valid-empty-service');
    expectValid('valid-unicode-service');
    expectValid('valid-script-service');
    const long = expectValid('valid-long-service');
    assert.equal(long.parsed.service.length, 10_000);
  });

  it('rejects a payload missing service or with a non-string service', () => {
    expectInvalid('missing-service');
    expectInvalid('service-number');
    expectInvalid('service-null');
    expectInvalid('service-object');
  });

  it('rejects any status other than the literal "ok"', () => {
    expectInvalid('wrong-status-degraded');
    expectInvalid('wrong-status-case');
    expectInvalid('wrong-status-number');
  });

  it('rejects extra unknown fields — no passthrough (AC-F04-6)', () => {
    expectInvalid('extra-field');
    expectInvalid('extra-nested-field');
    expectInvalid('prototype-pollution');
  });

  it('rejects non-object inputs (empty object, array, null, string, number, boolean)', () => {
    for (const label of ['empty-object', 'array', 'null', 'string', 'number', 'boolean']) {
      expectInvalid(label);
    }
  });
});
