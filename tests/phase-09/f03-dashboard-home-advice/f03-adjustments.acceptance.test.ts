/**
 * F03 — accept, reject and undo of proposed adjustments (AC-F03-3, AC-F03-4, AC-F03-10;
 * REQ-F03-4, REQ-F03-5; DR-110 C).
 *
 * The seeded proposal is a `reduce_volume` for the first week inside the 14-day
 * horizon; its validity and its applied plan/diff come from `validateAdjustment` /
 * `applyAdjustment` over the oracle adjustment context, so the tests fail on a
 * wrong context, a missing `readiness`, a missing `existingAdjustments` or a silent
 * repair — never on wording:
 *   - Accept writes a NEW `plans` row (version + 1, previous row kept byte-equal),
 *     sets the adjustment `accepted` with `appliedAt: now`, returns the oracle diff
 *     and touches no other collection;
 *   - a violation leaves the plan untouched and returns every oracle `code`;
 *   - an adapter write failure on `plans` leaves the adjustment `proposed`;
 *   - Reject sets `rejected` and writes no plan;
 *   - Undo restores the previous plan byte-equal as a new version and returns the
 *     adjustment to `proposed` / `appliedAt: null`, both from the same session and
 *     after a reload (previous `plans` row as the only source);
 *   - a second adjustment inside the weekly limit is rejected with `weekly_limit`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { adjustmentSchema, planSchema, type Adjustment, type Plan } from '@coach/shared';

import {
  ULID_PATTERN,
  createMemoryAdapter,
  engineExports,
  makeGoalRecord,
  makeProfileRecord,
  makeProposedAdjustment,
  makeTestServices,
  mutableWeekNo,
  nowOn,
  oracleApply,
  oracleValidate,
  ownerPlan,
  pickToday,
  readStored,
  sid,
  type MemoryAdapterDouble,
  type StoredRecords,
  type TestServices,
} from './f03-fixtures';

const { acceptAdjustment, rejectAdjustment, undoLastAccepted } = engineExports();

/** The plan row with the highest version (the current plan). */
function newestPlan(plans: readonly Plan[]): Plan {
  const sorted = [...plans].sort((left, right) => right.version - left.version);
  const first = sorted[0];

  if (first === undefined) {
    throw new Error('no plan row is stored');
  }

  return first;
}

function rowOf(
  adapter: MemoryAdapterDouble,
  collection: 'plans' | 'adjustments',
  id: string,
): Record<string, unknown> {
  const row = (adapter.rows(collection) as Record<string, unknown>[]).find(
    (item) => item.id === id,
  );

  if (row === undefined) {
    throw new Error(`no ${collection} row with id ${id}`);
  }

  return row;
}

interface AdjustmentCase {
  readonly adapter: MemoryAdapterDouble;
  readonly plan: Plan;
  readonly today: string;
  readonly now: string;
  readonly weekNo: number;
  readonly services: TestServices;
  readonly records: StoredRecords;
  readonly adjustment: Adjustment;
  readonly validation: ReturnType<typeof oracleValidate>;
}

function seedAdjustmentCase(
  factory: (weekNo: number) => Adjustment = (weekNo) => makeProposedAdjustment(weekNo),
): AdjustmentCase {
  const plan = ownerPlan();
  const today = pickToday(plan).date;
  const now = nowOn(today);
  const weekNo = mutableWeekNo(plan, today);
  const adapter = createMemoryAdapter();
  adapter.seed('profile', makeGoalRecord());
  adapter.seed('profile', makeProfileRecord({}));
  adapter.seed('plans', plan);
  const adjustment = factory(weekNo);
  adapter.seed('adjustments', adjustment);
  const records = readStored(adapter);

  return {
    adapter,
    plan,
    today,
    now,
    weekNo,
    services: makeTestServices(adapter.adapter, now),
    records,
    adjustment,
    validation: oracleValidate(records, now, adjustment, []),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F03-3 — Accept applies the adjustment through applyAdjustment', () => {
  it('writes a new plan version, keeps the previous row byte-equal, sets accepted and returns the oracle diff', async () => {
    const seeded = seedAdjustmentCase();
    expect(seeded.validation.ok, JSON.stringify(seeded.validation.violations)).toBe(true);
    const oracle = oracleApply(seeded.records, seeded.now, seeded.adjustment, []);
    expect(oracle.diff.weeks.length + oracle.diff.sessions.length).toBeGreaterThan(0);

    const result = await acceptAdjustment(seeded.services, seeded.adjustment);

    expect(result.ok, 'the seeded adjustment must be accepted').toBe(true);
    if (!result.ok) {
      throw new Error(`accept returned violations: ${JSON.stringify(result.violations)}`);
    }
    expect(JSON.parse(JSON.stringify(result.diff))).toEqual(
      JSON.parse(JSON.stringify(oracle.diff)),
    );

    const plans = seeded.adapter.rows('plans') as Plan[];
    expect(plans).toHaveLength(2);

    const previous = rowOf(seeded.adapter, 'plans', seeded.plan.id);
    expect(JSON.stringify(previous)).toBe(JSON.stringify(seeded.plan));

    const accepted = plans.find((plan) => plan.id !== seeded.plan.id);
    expect(accepted).toBeDefined();
    if (accepted === undefined) {
      return;
    }
    const validated = planSchema.parse(accepted);
    expect(validated.version).toBe(seeded.plan.version + 1);
    expect(validated.version).toBe(2);
    expect(validated.templateId).toBe(seeded.plan.templateId);
    expect(validated.inputHash).toBe(seeded.plan.inputHash);
    expect(validated.id).toMatch(ULID_PATTERN);
    expect(JSON.stringify(validated.weeks)).toBe(JSON.stringify(oracle.plan.weeks));

    const adjustment = adjustmentSchema.parse(
      rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id),
    );
    expect(adjustment.status).toBe('accepted');
    expect(adjustment.appliedAt).toBe(seeded.now);
    expect(adjustment.updatedAt).toBe(seeded.now);
    expect(adjustment.createdAt).toBe(seeded.adjustment.createdAt);

    expect(seeded.adapter.deletes).toHaveLength(0);
    for (const collection of seeded.adapter.writeCollections()) {
      expect(['plans', 'adjustments']).toContain(collection);
    }
  });

  it('leaves the plan untouched and returns every violation code when the adjustment is rejected', async () => {
    const seeded = seedAdjustmentCase((weekNo) =>
      makeProposedAdjustment(weekNo, {
        id: sid(81),
        params: { pct: 999 },
        reason: 'QA reason: an out-of-range volume cut',
      }),
    );
    expect(seeded.validation.ok, 'QA fixture problem: the invalid proposal validated').toBe(false);

    const result = await acceptAdjustment(seeded.services, seeded.adjustment);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect([...result.violations.map((violation) => violation.code)].sort()).toEqual(
        [...seeded.validation.violations.map((violation) => violation.code)].sort(),
      );
      expect(result.violations.length).toBeGreaterThan(0);
    }

    expect(seeded.adapter.rows('plans')).toHaveLength(1);
    expect(JSON.stringify(seeded.adapter.rows('plans')[0])).toBe(JSON.stringify(seeded.plan));

    const adjustment = rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id);
    expect(adjustment.status).toBe('proposed');
    expect(adjustment.appliedAt).toBeNull();
    expect(JSON.stringify(adjustment)).toBe(JSON.stringify(seeded.adjustment));
    expect(seeded.adapter.writeCollections()).not.toContain('plans');
  });

  it('keeps the adjustment proposed and writes no plan when the plans write fails', async () => {
    const seeded = seedAdjustmentCase();
    expect(seeded.validation.ok).toBe(true);
    seeded.adapter.setFailWrite((collection) => collection === 'plans');

    let failed = false;
    try {
      const result = await acceptAdjustment(seeded.services, seeded.adjustment);
      failed = result.ok === false;
    } catch {
      failed = true;
    }

    expect(failed, 'a plans write failure must not look like a success').toBe(true);
    expect(seeded.adapter.rows('plans')).toHaveLength(1);
    expect(JSON.stringify(seeded.adapter.rows('plans')[0])).toBe(JSON.stringify(seeded.plan));

    const adjustment = rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id);
    expect(adjustment.status).toBe('proposed');
    expect(adjustment.appliedAt).toBeNull();
  });

  it('rejects a second adjustment inside the weekly limit with weekly_limit and no plan write', async () => {
    const seeded = seedAdjustmentCase();
    expect(seeded.validation.ok).toBe(true);
    const second = makeProposedAdjustment(seeded.weekNo, {
      id: sid(83),
      params: { pct: 15 },
      reason: 'QA reason: a second cut in the same week',
    });
    expect(oracleValidate(seeded.records, seeded.now, second, []).ok).toBe(true);
    seeded.adapter.seed('adjustments', second);

    const first = await acceptAdjustment(seeded.services, seeded.adjustment);
    expect(first.ok).toBe(true);
    expect(seeded.adapter.rows('plans')).toHaveLength(2);

    const acceptedFirst = adjustmentSchema.parse(
      rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id),
    );
    const afterFirst = readStored(seeded.adapter);
    const oracleViolations = oracleValidate(afterFirst, seeded.now, second, [acceptedFirst]);
    expect(
      oracleViolations.violations.map((violation) => violation.code),
      'QA fixture problem: the oracle does not expect weekly_limit',
    ).toContain('weekly_limit');

    const result = await acceptAdjustment(seeded.services, second);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      const codes = result.violations.map((violation) => violation.code);
      expect(codes).toContain('weekly_limit');
      expect([...codes].sort()).toEqual(
        [...oracleViolations.violations.map((violation) => violation.code)].sort(),
      );
    }
    expect(seeded.adapter.rows('plans')).toHaveLength(2);
    expect(rowOf(seeded.adapter, 'adjustments', second.id).status).toBe('proposed');
  });
});

describe('AC-F03-4 — Reject and Undo', () => {
  it('rejects an adjustment without writing any plan', async () => {
    const seeded = seedAdjustmentCase();
    expect(seeded.validation.ok).toBe(true);

    await rejectAdjustment(seeded.services, seeded.adjustment);

    const adjustment = adjustmentSchema.parse(
      rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id),
    );
    expect(adjustment.status).toBe('rejected');
    expect(adjustment.appliedAt).toBeNull();
    expect(seeded.adapter.rows('plans')).toHaveLength(1);
    expect(JSON.stringify(seeded.adapter.rows('plans')[0])).toBe(JSON.stringify(seeded.plan));
    expect(seeded.adapter.writeCollections()).not.toContain('plans');
  });

  it('undoes an accept from the same session: restores the plan byte-equal and returns proposed', async () => {
    const seeded = seedAdjustmentCase();
    expect(seeded.validation.ok).toBe(true);
    const accepted = await acceptAdjustment(seeded.services, seeded.adjustment);
    expect(accepted.ok).toBe(true);
    const acceptedPlan = newestPlan(seeded.adapter.rows('plans') as Plan[]);
    expect(acceptedPlan.version).toBe(2);

    await undoLastAccepted(seeded.services);

    const plans = seeded.adapter.rows('plans') as Plan[];
    expect(plans, 'undo must append a restored version and delete nothing').toHaveLength(3);
    const restored = newestPlan(plans);
    expect(restored.version).toBeGreaterThan(acceptedPlan.version);
    expect(restored.id).not.toBe(seeded.plan.id);
    expect(restored.id).not.toBe(acceptedPlan.id);
    expect(JSON.stringify(restored.weeks), 'the restored plan must be byte-equal').toBe(
      JSON.stringify(seeded.plan.weeks),
    );
    expect(rowOf(seeded.adapter, 'plans', seeded.plan.id)).toEqual(
      JSON.parse(JSON.stringify(seeded.plan)),
    );

    const adjustment = adjustmentSchema.parse(
      rowOf(seeded.adapter, 'adjustments', seeded.adjustment.id),
    );
    expect(adjustment.status).toBe('proposed');
    expect(adjustment.appliedAt).toBeNull();
    expect(seeded.adapter.deletes).toHaveLength(0);
  });

  it('undoes after a reload: the previous plans row is the only source', async () => {
    const plan = ownerPlan();
    const today = pickToday(plan).date;
    const now = nowOn(today);
    const weekNo = mutableWeekNo(plan, today);
    const adapter = createMemoryAdapter();
    adapter.seed('profile', makeGoalRecord());
    adapter.seed('profile', makeProfileRecord({}));
    adapter.seed('plans', plan);

    const adjustment = makeProposedAdjustment(weekNo, { appliedAt: now });
    const records = readStored(adapter);
    const oracle = oracleApply(records, now, adjustment, []);
    const acceptedPlan = planSchema.parse({
      ...oracle.plan,
      id: sid(21),
      version: plan.version + 1,
      createdAt: now,
      updatedAt: now,
    });
    adapter.seed('plans', acceptedPlan);
    adapter.seed(
      'adjustments',
      adjustmentSchema.parse({ ...adjustment, status: 'accepted', updatedAt: now }),
    );

    // A fresh services object over the same stored rows: no in-memory AppliedAdjustment.
    const reloaded = makeTestServices(adapter.adapter, now);
    await undoLastAccepted(reloaded);

    const plans = adapter.rows('plans') as Plan[];
    expect(plans).toHaveLength(3);
    const restored = newestPlan(plans);
    expect(restored.version).toBeGreaterThan(acceptedPlan.version);
    expect(JSON.stringify(restored.weeks)).toBe(JSON.stringify(plan.weeks));
    expect(JSON.stringify(rowOf(adapter, 'plans', plan.id))).toBe(JSON.stringify(plan));

    const undone = adjustmentSchema.parse(rowOf(adapter, 'adjustments', adjustment.id));
    expect(undone.status).toBe('proposed');
    expect(undone.appliedAt).toBeNull();
    // With the injected fixed clock the accepted and restored rows share `updatedAt`;
    // the current plan is the highest version (DR-110 B tie-break would pick the older
    // fixture id). The assertion itself stays byte-equal on the restored plan.
    expect(newestPlan(readStored(adapter).plans).weeks).toEqual(plan.weeks);
  });
});
