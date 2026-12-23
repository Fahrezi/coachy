/**
 * F06 — `Advice` and `Adjustment` acceptance tests.
 *
 * Written from the feature card
 * (`docs/reports/phase-02/features/F06-advice-adjustment-agent-schemas.md`,
 * REQ-F06-1..3, AC-F06-1..3, AC-F06-10) and `COACH_APP_BUILD_PLAN_V2.md` §5.4 /
 * `docs/reports/decisions.md` DR-17/DR-18/DR-02, before reading
 * `domain/advice.ts` / `domain/adjustment.ts`.
 *
 * Every rejection asserts the exact issue path and a non-empty message
 * (AC-F06-10); every strict-object unknown key is asserted on the parent path
 * with the key in `issue.keys` and in the message (DR-25 B).
 */
import { describe, expect, it } from 'vitest';

import { adviceSchema } from '../../../packages/shared/src/domain/advice';
import {
  adjustmentParamsSchema,
  adjustmentSchema,
  adjustmentTypeSchema,
} from '../../../packages/shared/src/domain/adjustment';
import {
  ADJUSTMENT_KEYS,
  ADJUSTMENT_PARAMS,
  ADJUSTMENT_TYPES,
  ADVICE_KEYS,
  ENVELOPE_KEYS,
  UNKNOWN_ADJUSTMENT_TYPES,
  SECOND_ULID,
  STATUSES,
  VALID_ULID,
  adjustment,
  advice,
  assertReadableIssues,
  clone,
  envelope,
  expectAccepts,
  expectIssueAtPath,
  expectRejectedUnder,
  expectUnrecognizedKey,
  issuesOf,
  longKey,
  longString,
  paramsWithKeys,
  rejectPaths,
  stableStringify,
  withPath,
  withoutPath,
} from './f06-fixtures';

describe('AC-F06-1 — adviceSchema', () => {
  it('parses a valid engine advice with both links null (card vector)', () => {
    const value = advice();
    const result = adviceSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(stableStringify(result.data)).toBe(stableStringify(value));
    expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([...ADVICE_KEYS]);
    expect((result.data as { source: string }).source).toBe('engine');
    expect((result.data as { ruleId: string }).ruleId).toBe('R09');
    expect((result.data as { severity: string }).severity).toBe('warn');
    expect((result.data as { plannedSessionId: unknown }).plannedSessionId).toBeNull();
    expect((result.data as { activityId: unknown }).activityId).toBeNull();
  });

  it('accepts a valid AI advice (source "ai", ruleId null)', () => {
    expectAccepts(
      adviceSchema,
      advice({ source: 'ai', ruleId: null, message: 'The long run drifted 20 s/km slower.' }),
      'ai advice',
    );
  });

  it('rejects source "engine" with ruleId null on the ruleId path (cross-field)', () => {
    const issue = expectIssueAtPath(
      adviceSchema,
      advice({ source: 'engine', ruleId: null }),
      'ruleId',
      'engine advice without rule id',
    );
    expect(issue.message.length).toBeGreaterThan(0);
  });

  it('rejects source "ai" with a ruleId on the ruleId path (cross-field)', () => {
    expectIssueAtPath(
      adviceSchema,
      advice({ source: 'ai', ruleId: 'R09' }),
      'ruleId',
      'ai advice with a rule id',
    );
  });

  it('accepts every contracted source and rejects anything else', () => {
    for (const source of ['engine', 'ai'] as const) {
      expectAccepts(
        adviceSchema,
        advice({ source, ruleId: source === 'engine' ? 'R09' : null }),
        `source ${source}`,
      );
    }
    for (const source of ['human', 'AI', 'Engine', '', 0, null, undefined]) {
      expectIssueAtPath(
        adviceSchema,
        advice({ source, ruleId: 'R09' }),
        'source',
        `source ${String(source)}`,
      );
    }
  });

  it('accepts every contracted severity and rejects anything else', () => {
    for (const severity of ['info', 'warn', 'alert'] as const) {
      expectAccepts(adviceSchema, advice({ severity }), `severity ${severity}`);
    }
    for (const severity of ['error', 'WARN', '', 1, null, undefined]) {
      expectIssueAtPath(
        adviceSchema,
        advice({ severity }),
        'severity',
        `severity ${String(severity)}`,
      );
    }
  });

  it('bounds ruleId to 1-20 characters', () => {
    expectAccepts(adviceSchema, advice({ ruleId: 'R' }), 'ruleId 1 char');
    expectAccepts(adviceSchema, advice({ ruleId: longString(20) }), 'ruleId 20 chars');
    expectIssueAtPath(adviceSchema, advice({ ruleId: '' }), 'ruleId', 'ruleId empty');
    expectIssueAtPath(
      adviceSchema,
      advice({ ruleId: longString(21) }),
      'ruleId',
      'ruleId 21 chars',
    );
    expectIssueAtPath(adviceSchema, advice({ ruleId: 9 }), 'ruleId', 'ruleId number');
  });

  it('bounds message to 400 characters', () => {
    expectAccepts(adviceSchema, advice({ message: 'x' }), 'message 1 char');
    expectAccepts(adviceSchema, advice({ message: longString(400) }), 'message 400 chars');
    expectIssueAtPath(
      adviceSchema,
      advice({ message: longString(401) }),
      'message',
      'message 401 chars',
    );
  });

  it('validates the local date and both ULID links', () => {
    expectAccepts(adviceSchema, advice({ date: '2026-02-28' }), 'valid leap-day date');
    for (const date of ['2026-02-30', '2026-12-6', '2026-13-01', '06-12-2026', 20261206]) {
      expectIssueAtPath(adviceSchema, advice({ date }), 'date', `date ${String(date)}`);
    }

    expectAccepts(
      adviceSchema,
      advice({ plannedSessionId: SECOND_ULID, activityId: VALID_ULID }),
      'both links set',
    );
    for (const link of ['plannedSessionId', 'activityId'] as const) {
      for (const bad of ['', 'not-a-ulid', '01arz3ndektsv4rrffq69g5fav', VALID_ULID.slice(1)]) {
        expectIssueAtPath(
          adviceSchema,
          advice({ [link]: bad }),
          link,
          `${link} = ${JSON.stringify(bad)}`,
        );
      }
    }
  });

  it('requires the five envelope fields and a valid envelope value set', () => {
    for (const field of ENVELOPE_KEYS) {
      expectIssueAtPath(adviceSchema, withoutPath(advice(), field), field, `missing ${field}`);
      expectIssueAtPath(adviceSchema, advice({ [field]: undefined }), field, `${field} undefined`);
    }
    expectIssueAtPath(adviceSchema, advice({ id: 'nope' }), 'id', 'non-ULID id');
    expectIssueAtPath(adviceSchema, advice({ schemaVersion: 2 }), 'schemaVersion', 'version 2');
    expectIssueAtPath(
      adviceSchema,
      advice({ createdAt: '2026-12-06' }),
      'createdAt',
      'date-only createdAt',
    );
    expectIssueAtPath(
      adviceSchema,
      advice({ updatedAt: '2026-12-06T05:30:00+07:00' }),
      'updatedAt',
      'offset updatedAt',
    );
    expectAccepts(
      adviceSchema,
      advice({ deletedAt: '2026-12-20T00:00:00.000Z' }),
      'tombstone advice',
    );
    expectAccepts(adviceSchema, advice({ deletedAt: null }), 'live advice');
  });

  it('rejects an unknown key at the root on the parent path (DR-25 B)', () => {
    expectUnrecognizedKey(
      adviceSchema,
      advice({ ruleID: 'R09' }),
      'ruleID',
      '',
      'advice unknown key',
    );
    expectUnrecognizedKey(adviceSchema, advice({ note: 'x' }), 'note', '', 'advice extra key');
  });

  it('fails on non-object input without throwing', () => {
    for (const value of [null, undefined, 'advice', 42, true, [], [advice()]]) {
      expect(() => adviceSchema.safeParse(value)).not.toThrow();
      expect(adviceSchema.safeParse(value).success).toBe(false);
      const issues = issuesOf(
        adviceSchema,
        value,
        `advice input ${JSON.stringify(value) ?? 'undefined'}`,
      );
      assertReadableIssues(issues, 'advice non-object');
    }
  });
});

describe('AC-F06-2 — the twelve contracted adjustment types only (DR-02 / DR-97)', () => {
  it('accepts exactly the twelve contracted types', () => {
    for (const type of ADJUSTMENT_TYPES) {
      expectAccepts(adjustmentTypeSchema, type, `adjustment type ${type}`);
      expectAccepts(adjustmentSchema, adjustment({ type }), `adjustment with ${type}`);
    }
  });

  it('rejects every genuinely unknown adjustment type id', () => {
    expect([...UNKNOWN_ADJUSTMENT_TYPES]).toHaveLength(7);
    for (const type of UNKNOWN_ADJUSTMENT_TYPES) {
      expect(adjustmentTypeSchema.safeParse(type).success, type).toBe(false);
      expectIssueAtPath(adjustmentSchema, adjustment({ type }), 'type', `adjustment ${type}`);
    }
  });

  it('rejects case variants, empty strings and non-strings', () => {
    for (const type of ['REPEAT_WEEK', 'Repeat_Week', 'repeat weekly', '', 1, null, undefined]) {
      expect(adjustmentTypeSchema.safeParse(type).success, String(type)).toBe(false);
    }
  });
});

describe('AC-F06-3 — adjustmentSchema', () => {
  it('parses the card vector with status "proposed", appliedAt null and its params', () => {
    const value = adjustment();
    const result = adjustmentSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(stableStringify(result.data)).toBe(stableStringify(value));
    expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([
      ...ADJUSTMENT_KEYS,
    ]);
    const data = result.data as { params: Record<string, unknown>; status: string };
    expect(data.status).toBe('proposed');
    expect(data.params).toEqual(ADJUSTMENT_PARAMS);
  });

  it('accepts every status and keeps appliedAt null', () => {
    for (const status of STATUSES) {
      expectAccepts(adjustmentSchema, adjustment({ status, appliedAt: null }), `status ${status}`);
    }
    expectAccepts(
      adjustmentSchema,
      adjustment({ status: 'accepted', appliedAt: '2026-12-07T04:15:00.000Z' }),
      'accepted with appliedAt',
    );
    expectAccepts(
      adjustmentSchema,
      adjustment({ status: 'rejected', appliedAt: null }),
      'rejected without appliedAt',
    );
    for (const status of ['pending', 'APPLIED', '', 1, null, undefined]) {
      expectIssueAtPath(
        adjustmentSchema,
        adjustment({ status }),
        'status',
        `status ${String(status)}`,
      );
    }
  });

  it('bounds params to 20 keys (20 accepted, 21 rejected)', () => {
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: paramsWithKeys(20) }),
      'params with 20 keys',
    );
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: paramsWithKeys(20, null) }),
      'params with 20 null values',
    );
    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ params: paramsWithKeys(21) }),
      'params',
      'params with 21 keys',
    );
  });

  it('rejects nested object and array values in params (flat record only)', () => {
    for (const value of [{ nested: 1 }, [1], [{}], { a: { b: { c: 1 } } }]) {
      const issues = expectRejectedUnder(
        adjustmentSchema,
        adjustment({ params: { key: value } }),
        'params',
        `params.${JSON.stringify(value)}`,
      );
      expect(issues.length).toBeGreaterThan(0);
    }
  });

  it('bounds a params string value to 200 characters and a key to 1-50', () => {
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: { note: 'x' } }),
      'params short key/value',
    );
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: { note: longString(200) } }),
      'params 200-char value',
    );
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: { [longKey(50)]: 1 } }),
      'params 50-char key',
    );
    expectAccepts(
      adjustmentSchema,
      adjustment({ params: { [longKey(1)]: 1 } }),
      'params 1-char key',
    );

    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ params: { note: longString(201) } }),
      'params.note',
      'params 201-char value',
    );
    expectRejectedUnder(
      adjustmentSchema,
      adjustment({ params: { [longKey(51)]: 1 } }),
      'params',
      'params 51-char key',
    );
    expectRejectedUnder(
      adjustmentSchema,
      adjustment({ params: { '': 1 } }),
      'params',
      'params empty key',
    );
  });

  it('accepts only string / number / boolean / null param values', () => {
    for (const value of ['text', 0, -10, 1.5, true, false, null]) {
      expectAccepts(
        adjustmentSchema,
        adjustment({ params: { value } }),
        `params value ${String(value)}`,
      );
    }
    for (const value of [undefined, Number.NaN, Number.POSITIVE_INFINITY, 1n, () => 1]) {
      expectRejectedUnder(
        adjustmentSchema,
        adjustment({ params: { value } }),
        'params',
        `params value ${String(value)}`,
      );
    }
  });

  it('bounds reason to 400 characters', () => {
    expectAccepts(adjustmentSchema, adjustment({ reason: 'x' }), 'reason 1 char');
    expectAccepts(adjustmentSchema, adjustment({ reason: longString(400) }), 'reason 400 chars');
    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ reason: longString(401) }),
      'reason',
      'reason 401 chars',
    );
  });

  it('applies the same source/ruleId cross-field rule as Advice', () => {
    expectAccepts(adjustmentSchema, adjustment({ source: 'ai', ruleId: null }), 'ai adjustment');
    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ source: 'engine', ruleId: null }),
      'ruleId',
      'engine adjustment without rule id',
    );
    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ source: 'ai', ruleId: 'R09' }),
      'ruleId',
      'ai adjustment with rule id',
    );
    expectIssueAtPath(
      adjustmentSchema,
      adjustment({ ruleId: longString(21) }),
      'ruleId',
      'adjustment ruleId 21 chars',
    );
  });

  it('bounds targetWeekNo to integer 1-104 or null', () => {
    expectAccepts(adjustmentSchema, adjustment({ targetWeekNo: 1 }), 'targetWeekNo 1');
    expectAccepts(adjustmentSchema, adjustment({ targetWeekNo: 104 }), 'targetWeekNo 104');
    expectAccepts(adjustmentSchema, adjustment({ targetWeekNo: null }), 'targetWeekNo null');
    for (const targetWeekNo of [0, 105, -1, 1.5, '4', undefined]) {
      expectIssueAtPath(
        adjustmentSchema,
        adjustment({ targetWeekNo }),
        'targetWeekNo',
        `targetWeekNo ${String(targetWeekNo)}`,
      );
    }
  });

  it('validates targetSessionId (ULID or null) and appliedAt (UTC ISO or null)', () => {
    expectAccepts(
      adjustmentSchema,
      adjustment({ targetSessionId: SECOND_ULID }),
      'targetSessionId ULID',
    );
    expectAccepts(adjustmentSchema, adjustment({ targetSessionId: null }), 'targetSessionId null');
    for (const targetSessionId of ['nope', '', VALID_ULID.toLowerCase()]) {
      expectIssueAtPath(
        adjustmentSchema,
        adjustment({ targetSessionId }),
        'targetSessionId',
        `targetSessionId ${targetSessionId}`,
      );
    }

    expectAccepts(adjustmentSchema, adjustment({ appliedAt: null }), 'appliedAt null');
    expectAccepts(
      adjustmentSchema,
      adjustment({ appliedAt: '2026-12-07T04:15:00.000Z' }),
      'appliedAt UTC ISO',
    );
    for (const appliedAt of [
      '2026-12-07',
      '2026-12-07T04:15:00+07:00',
      'yesterday',
      0,
      undefined,
    ]) {
      expectIssueAtPath(
        adjustmentSchema,
        adjustment({ appliedAt }),
        'appliedAt',
        `appliedAt ${String(appliedAt)}`,
      );
    }
  });

  it('requires the envelope and rejects unknown keys on the parent path', () => {
    for (const field of ENVELOPE_KEYS) {
      expectIssueAtPath(
        adjustmentSchema,
        withoutPath(adjustment(), field),
        field,
        `missing ${field}`,
      );
    }
    expectIssueAtPath(adjustmentSchema, adjustment({ id: 'nope' }), 'id', 'non-ULID id');
    expectUnrecognizedKey(
      adjustmentSchema,
      adjustment({ diff: {} }),
      'diff',
      '',
      'adjustment unknown key',
    );
  });

  it('fails on non-object input without throwing', () => {
    for (const value of [null, undefined, 'adjustment', 7, [], [adjustment()]]) {
      expect(() => adjustmentSchema.safeParse(value)).not.toThrow();
      expect(adjustmentSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('REQ-F06-2 — adjustmentParamsSchema is a flat, bounded record', () => {
  it('parses a record of primitives by itself', () => {
    const result = adjustmentParamsSchema.safeParse({ ...ADJUSTMENT_PARAMS });
    expect(result.success).toBe(true);
  });

  it('keeps every accepted value a JSON primitive and the key count at most 20', () => {
    for (const params of [
      {},
      paramsWithKeys(1),
      paramsWithKeys(20),
      { a: 'x', b: 1, c: true, d: null },
    ]) {
      const result = adjustmentParamsSchema.safeParse(params);
      expect(result.success).toBe(true);
      if (!result.success) {
        continue;
      }
      const parsed = result.data as Record<string, unknown>;
      expect(Object.keys(parsed).length).toBeLessThanOrEqual(20);
      for (const value of Object.values(parsed)) {
        expect(['string', 'number', 'boolean', 'object']).toContain(typeof value);
        if (typeof value === 'object') {
          expect(value).toBeNull();
        }
      }
    }
  });

  it('rejects a deep chain of nested objects without recursing forever', () => {
    let deep: unknown = 1;
    for (let depth = 0; depth < 5000; depth += 1) {
      deep = { nested: deep };
    }
    const issues = expectRejectedUnder(
      adjustmentParamsSchema,
      { chain: deep },
      'chain',
      'deeply nested params value',
    );
    expect(issues.length).toBeGreaterThan(0);
  });

  it('never pollutes Object.prototype through a __proto__/constructor payload', () => {
    const payload = JSON.parse(
      '{"safe":1,"__proto__":{"polluted":"yes"},"constructor":{"prototype":{"polluted":"yes"}}}',
    ) as Record<string, unknown>;
    const result = adjustmentParamsSchema.safeParse(payload);

    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
    if (result.success) {
      const parsed = result.data as Record<string, unknown>;
      expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
      expect(parsed.polluted).toBeUndefined();
      expect(Object.keys(parsed).length).toBeLessThanOrEqual(20);
      // Whatever survives must be a primitive; never a nested object handed on.
      for (const value of Object.values(parsed)) {
        expect(['string', 'number', 'boolean']).toContain(typeof value);
      }
      expect(parsed.safe).toBe(1);
    } else {
      expect(result.error.issues.length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F06-10 — readable errors for every rejection', () => {
  it('reports a field path and a non-empty message for a multi-error payload', () => {
    const issues = issuesOf(
      adviceSchema,
      advice({ source: 'human', severity: 'error', date: '2026-02-30', message: longString(401) }),
      'multi-error advice',
    );
    expect(issues.length).toBeGreaterThanOrEqual(4);
    assertReadableIssues(issues, 'multi-error advice');
    const paths = issues.map((issue) => issue.path.join('.'));
    for (const expected of ['source', 'severity', 'date', 'message']) {
      expect(paths, expected).toContain(expected);
    }
  });

  it('names the offending nested path inside a rejected adjustment', () => {
    const paths = rejectPaths(
      adjustmentSchema,
      adjustment({ params: { weeks: 1, nested: { a: 1 } } }),
      'nested params',
    );
    expect(paths).toContain('params.nested');
  });

  it('a valid clone never mutates the input fixture', () => {
    const value = adjustment();
    const snapshot = stableStringify(value);
    adjustmentSchema.safeParse(value);
    expect(stableStringify(value)).toBe(snapshot);
    expect(envelope().id).toBe(clone(advice()).id);
    const patched = withPath(advice(), 'message', 'x') as { message: string };
    expect(patched.message).toBe('x');
  });
});
