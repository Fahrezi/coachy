/**
 * F03 — `runEngine`: `evaluate` → stored `Advice` / `Adjustment` records and dedup
 * (AC-F03-2; REQ-F03-2; DR-110 C; DR-110 B).
 *
 * A pain review makes the engine emit both advice and an adjustment draft, so the
 * run covers every branch of the mapping. Every expectation is the oracle of the
 * stored records (`evaluate` over the REQ-F03-1 context), never a copy of the code
 * under test:
 *   - advice records: `source: 'engine'`, `ruleId`, severity, message, date and the
 *     session/activity links of the engine output, schema-valid, stamped with
 *     `AppServices.now()`;
 *   - adjustment records: `status: 'proposed'`, `appliedAt: null`, draft params,
 *     reason, ruleId and targets;
 *   - a second run writes nothing: advice is deduped by
 *     `(ruleId, date, plannedSessionId, activityId)`, an adjustment by
 *     `(type, ruleId, targetWeekNo, targetSessionId, date)` in any status;
 *   - only `advice` and `adjustments` are written, nothing is deleted, nothing is
 *     logged.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { RULES } from '@coach/coach-engine';
import { adjustmentSchema, adviceSchema } from '@coach/shared';

import {
  ISO_INSTANT_PATTERN,
  ULID_PATTERN,
  createMemoryAdapter,
  daysBefore,
  engineExports,
  localDateOf,
  makeAdviceRecord,
  makeGoalRecord,
  makePainReviewRecord,
  makeProfileRecord,
  makeTestServices,
  nowOn,
  oracleEvaluate,
  ownerPlan,
  pickToday,
  type MemoryAdapterDouble,
  type TestServices,
} from './f03-fixtures';

const { runEngine } = engineExports();

const RULE_IDS = RULES.map((rule) => rule.id);

interface PainCase {
  readonly adapter: MemoryAdapterDouble;
  readonly today: string;
  readonly now: string;
  readonly services: TestServices;
  readonly oracle: ReturnType<typeof oracleEvaluate>;
}

/** Profile, goal, plan and one pain review: the engine emits advice and a draft. */
function seedPainCase(): PainCase {
  const plan = ownerPlan();
  const today = pickToday(plan).date;
  const now = nowOn(today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord({}));
  adapter.seed('plans', plan);
  adapter.seed('runReviews', makePainReviewRecord(0, daysBefore(today, 1)));
  const oracle = oracleEvaluate(adapter, now);

  expect(oracle.advice.length, 'QA fixture problem: the engine emitted no advice').toBeGreaterThan(
    0,
  );
  expect(
    oracle.adjustments.length,
    'QA fixture problem: the engine emitted no adjustment draft',
  ).toBeGreaterThan(0);

  return { adapter, today, now, services: makeTestServices(adapter.adapter, now), oracle };
}

function adviceFields(record: {
  ruleId: unknown;
  severity: unknown;
  message: unknown;
  date: unknown;
  plannedSessionId: unknown;
  activityId: unknown;
}): string {
  return JSON.stringify([
    record.ruleId,
    record.severity,
    record.message,
    record.date,
    record.plannedSessionId,
    record.activityId,
  ]);
}

function canonicalParams(params: unknown): unknown {
  if (typeof params !== 'object' || params === null) {
    return params;
  }

  const record = params as Record<string, unknown>;

  return Object.keys(record)
    .sort()
    .map((key) => [key, record[key]]);
}

function draftFields(record: {
  type: unknown;
  params: unknown;
  reason: unknown;
  ruleId: unknown;
  source: unknown;
  targetWeekNo: unknown;
  targetSessionId: unknown;
}): string {
  return JSON.stringify([
    record.type,
    canonicalParams(record.params),
    record.reason,
    record.ruleId,
    record.source,
    record.targetWeekNo,
    record.targetSessionId,
  ]);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F03-2 — runEngine maps evaluate output onto stored records', () => {
  it('persists one engine advice record per engine advice line, with its rule id and links', async () => {
    const { adapter, now, services, oracle } = seedPainCase();

    const run = await runEngine(services, null);
    const stored = adapter.rows('advice') as Record<string, unknown>[];

    expect(stored).toHaveLength(oracle.advice.length);
    expect(
      stored.map((record) => adviceFields(record)).sort(),
      'stored advice must equal the evaluate oracle',
    ).toEqual(oracle.advice.map((advice) => adviceFields(advice)).sort());

    for (const row of stored) {
      const parsed = adviceSchema.parse(row);
      expect(parsed.source).toBe('engine');
      expect(parsed.ruleId).not.toBeNull();
      expect(RULE_IDS).toContain(parsed.ruleId);
      expect(parsed.id).toMatch(ULID_PATTERN);
      expect(row.schemaVersion).toBe(1);
      expect(row.createdAt).toBe(now);
      expect(row.updatedAt).toBe(now);
      expect(row.deletedAt).toBeNull();
      expect(String(row.updatedAt)).toMatch(ISO_INSTANT_PATTERN);
    }

    const storedIds = new Set(stored.map((record) => String(record.id)));
    expect(Array.isArray(run.advice)).toBe(true);
    for (const advice of run.advice) {
      expect(storedIds, 'runEngine returned advice that was not persisted').toContain(advice.id);
    }
    expect(typeof run.skipped).toBe('number');
  });

  it('persists adjustment drafts as proposed with appliedAt null and the engine params', async () => {
    const { adapter, now, services, oracle } = seedPainCase();

    const run = await runEngine(services, null);
    const stored = adapter.rows('adjustments') as Record<string, unknown>[];

    expect(stored).toHaveLength(oracle.adjustments.length);
    expect(
      stored.map((record) => draftFields(record)).sort(),
      'stored adjustments must equal the evaluate oracle drafts',
    ).toEqual(
      oracle.adjustments
        .map((draft) =>
          draftFields({
            ...draft,
            source: 'engine',
          }),
        )
        .sort(),
    );

    for (const row of stored) {
      const parsed = adjustmentSchema.parse(row);
      expect(parsed.source).toBe('engine');
      expect(parsed.status).toBe('proposed');
      expect(parsed.appliedAt).toBeNull();
      expect(parsed.ruleId).not.toBeNull();
      expect(RULE_IDS).toContain(parsed.ruleId);
      expect(parsed.id).toMatch(ULID_PATTERN);
      expect(row.createdAt).toBe(now);
      expect(row.updatedAt).toBe(now);
    }

    const storedIds = new Set(stored.map((record) => String(record.id)));
    expect(Array.isArray(run.adjustments)).toBe(true);
    for (const adjustment of run.adjustments) {
      expect(storedIds).toContain(adjustment.id);
    }
  });

  it('writes only advice and adjustments, deletes nothing and logs nothing', async () => {
    const { adapter, services, oracle } = seedPainCase();
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    await runEngine(services, null);

    expect(adapter.deletes).toHaveLength(0);
    expect(adapter.rows('plans')).toHaveLength(1);
    expect(adapter.rows('profile')).toHaveLength(2);
    for (const collection of adapter.writeCollections()) {
      expect(['advice', 'adjustments']).toContain(collection);
    }
    expect(adapter.writes).toHaveLength(oracle.advice.length + oracle.adjustments.length);
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F03-2 — dedup: a rerun writes nothing twice', () => {
  it('keeps every advice and adjustment key unique when the engine runs again', async () => {
    const { adapter, services, now } = seedPainCase();
    await runEngine(services, null);

    const adviceAfterFirst = adapter.rows('advice');
    const adjustmentsAfterFirst = adapter.rows('adjustments');
    const writesAfterFirst = adapter.writes.length;
    expect(adviceAfterFirst.length).toBeGreaterThan(0);
    expect(adjustmentsAfterFirst.length).toBeGreaterThan(0);

    const second = await runEngine(services, null);

    expect(adapter.writes.length, 'a rerun must not write any record').toBe(writesAfterFirst);
    expect(adapter.rows('advice')).toEqual(adviceAfterFirst);
    expect(adapter.rows('adjustments')).toEqual(adjustmentsAfterFirst);
    expect(typeof second.skipped).toBe('number');

    const adviceKeys = (adapter.rows('advice') as Record<string, unknown>[]).map((row) =>
      JSON.stringify([row.ruleId, row.date, row.plannedSessionId, row.activityId]),
    );
    expect(new Set(adviceKeys).size).toBe(adviceKeys.length);

    const adjustmentKeys = (adapter.rows('adjustments') as Record<string, unknown>[]).map((row) =>
      JSON.stringify([
        row.type,
        row.ruleId,
        row.targetWeekNo,
        row.targetSessionId,
        localDateOf(now),
      ]),
    );
    expect(new Set(adjustmentKeys).size).toBe(adjustmentKeys.length);
  });

  it('skips an advice line whose (ruleId, date, plannedSessionId, activityId) is already stored', async () => {
    const { adapter, services, oracle } = seedPainCase();
    const first = oracle.advice[0] as (typeof oracle.advice)[number];
    const earlier = makeAdviceRecord(0, {
      ruleId: first.ruleId,
      severity: first.severity,
      message: 'QA earlier advice with the same key',
      date: first.date,
      plannedSessionId: first.plannedSessionId,
      activityId: first.activityId,
    });
    adapter.seed('advice', earlier);

    await runEngine(services, null);

    const stored = adapter.rows('advice') as Record<string, unknown>[];
    const sameKey = stored.filter(
      (row) =>
        row.ruleId === first.ruleId &&
        row.date === first.date &&
        row.plannedSessionId === first.plannedSessionId &&
        row.activityId === first.activityId,
    );

    expect(sameKey).toHaveLength(1);
    expect(sameKey[0]?.id).toBe(earlier.id);
    expect(stored).toHaveLength(oracle.advice.length);
  });

  it('skips an adjustment whose (type, ruleId, targetWeekNo, targetSessionId, date) exists in any status', async () => {
    const { adapter, services, now, oracle } = seedPainCase();
    const draft = oracle.adjustments[0] as (typeof oracle.adjustments)[number];
    const earlierAccepted = adjustmentSchema.parse({
      id: '01ARZ3NDEKTSV4RRFFQ69G5F80',
      schemaVersion: 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      type: draft.type,
      params: draft.params,
      reason: draft.reason,
      source: 'engine',
      ruleId: draft.ruleId,
      status: 'accepted',
      targetWeekNo: draft.targetWeekNo,
      targetSessionId: draft.targetSessionId,
      appliedAt: now,
    });
    adapter.seed('adjustments', earlierAccepted);

    await runEngine(services, null);

    const stored = adapter.rows('adjustments') as Record<string, unknown>[];
    const sameKey = stored.filter(
      (row) =>
        row.type === draft.type &&
        row.ruleId === draft.ruleId &&
        row.targetWeekNo === draft.targetWeekNo &&
        row.targetSessionId === draft.targetSessionId,
    );

    expect(sameKey).toHaveLength(1);
    expect(sameKey[0]?.id).toBe(earlierAccepted.id);
    expect(sameKey[0]?.status).toBe('accepted');
    expect(stored, 'the other drafts of the run are still written').toHaveLength(
      oracle.adjustments.length,
    );
    expect(adapter.rows('advice')).toHaveLength(oracle.advice.length);
  });
});
