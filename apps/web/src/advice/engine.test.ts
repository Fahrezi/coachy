import { applyAdjustment, type AdjustmentContext } from '@coach/coach-engine';
import type { Adjustment } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { AppServices } from '../app/services';
import {
  TEST_NOW,
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  makeAdjustment,
  makeRunReview,
  sid,
} from '../dashboard/fixtures';
import { buildAdjustmentContext, loadEngineRecords, loadPlanRows } from './context';
import {
  EngineResultError,
  acceptAdjustment,
  adjustmentDedupKey,
  adviceDedupKey,
  appliedDiffFor,
  clearAppliedInSession,
  draftFromAdjustment,
  previewAdjustment,
  rejectAdjustment,
  runEngine,
  undoLastAccepted,
} from './engine';

function ruleIds(advice: readonly { ruleId: string | null }[]): string[] {
  return advice.map((record) => record.ruleId ?? '').sort();
}

function proposalOfType(adjustments: readonly Adjustment[], type: Adjustment['type']): Adjustment {
  const found = adjustments.find((adjustment) => adjustment.type === type);
  expect(found).toBeDefined();
  if (found === undefined) {
    throw new Error(`expected a ${type} proposal`);
  }
  return found;
}

describe('runEngine (REQ-F03-2, AC-F03-2)', () => {
  it('persists engine advice and proposed adjustments with source engine and rule ids', async () => {
    clearAppliedInSession();
    const { services, fake } = createSeededServices();

    const run = await runEngine(services, null);

    expect(ruleIds(run.advice)).toStrictEqual(['R01', 'R02', 'R09']);
    expect(run.adjustments.map((adjustment) => adjustment.type).sort()).toStrictEqual([
      'reduce_volume',
      'repeat_week',
    ]);
    expect(run.skipped).toBe(0);

    const reduce = proposalOfType(run.adjustments, 'reduce_volume');
    expect(reduce?.source).toBe('engine');
    expect(reduce?.ruleId).toBe('R01');
    expect(reduce?.status).toBe('proposed');
    expect(reduce?.appliedAt).toBeNull();
    expect(reduce?.targetWeekNo).toBe(6);

    for (const record of run.advice) {
      expect(record.source).toBe('engine');
      expect(record.ruleId).not.toBeNull();
      expect(record.createdAt).toBe(TEST_NOW);
    }

    // Only `advice` and `adjustments` are written.
    expect([...new Set(fake.writes.map((entry) => entry.collection))].sort()).toStrictEqual([
      'adjustments',
      'advice',
    ]);
    expect(fake.rows.get('advice')).toHaveLength(3);
    expect(fake.rows.get('adjustments')).toHaveLength(2);
  });

  it('dedupes advice and adjustments on an identical rerun', async () => {
    clearAppliedInSession();
    const { services, fake } = createSeededServices();

    const first = await runEngine(services, null);
    const writesAfterFirst = fake.writes.length;
    const second = await runEngine(services, null);

    expect(first.advice.length + first.adjustments.length).toBe(5);
    expect(second.advice).toStrictEqual([]);
    expect(second.adjustments).toStrictEqual([]);
    expect(second.skipped).toBe(5);
    expect(fake.writes.length).toBe(writesAfterFirst);
  });

  it('dedupes an adjustment in any status (an accepted one is never proposed twice)', async () => {
    clearAppliedInSession();
    const { services } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');

    const accepted = await acceptAdjustment(services, proposal);
    expect(accepted.ok).toBe(true);

    const rerun = await runEngine(services, null);
    expect(rerun.adjustments).toStrictEqual([]);
    expect(rerun.skipped).toBeGreaterThanOrEqual(5);
  });

  it('writes nothing when the context is incomplete (no partial context is passed)', async () => {
    const { services, fake } = createSeededServices({ plan: null });

    const run = await runEngine(services, null);

    expect(run).toStrictEqual({ advice: [], adjustments: [], skipped: 0 });
    expect(fake.writes).toStrictEqual([]);
  });

  it('writes nothing when there is no usable baseline VDOT', async () => {
    const { services, fake } = createSeededServices({ profile: null });

    const run = await runEngine(services, null);

    expect(run).toStrictEqual({ advice: [], adjustments: [], skipped: 0 });
    expect(fake.writes).toStrictEqual([]);
  });

  it('builds the documented dedup keys', () => {
    expect(
      adviceDedupKey({
        ruleId: 'R09',
        date: TEST_TODAY,
        plannedSessionId: null,
        activityId: sid(200),
      }),
    ).toBe(`R09|${TEST_TODAY}||${sid(200)}`);
    expect(
      adjustmentDedupKey(
        { type: 'reduce_volume', ruleId: 'R01', targetWeekNo: 6, targetSessionId: null },
        TEST_TODAY,
      ),
    ).toBe(`reduce_volume|R01|6||${TEST_TODAY}`);
  });

  it('exposes the seven-key draft shape of a stored adjustment', () => {
    const adjustment = makeAdjustment('reduce_volume', { id: sid(510) });

    expect(Object.keys(draftFromAdjustment(adjustment)).sort()).toStrictEqual([
      'params',
      'reason',
      'ruleId',
      'source',
      'targetSessionId',
      'targetWeekNo',
      'type',
    ]);
  });

  it('reads a stored run review into the context strength-free review list', async () => {
    const { services } = createSeededServices({ runReviews: [makeRunReview()] });

    const loaded = await loadEngineRecords(services);

    expect(loaded.runReviews).toHaveLength(1);
    expect(loaded.runReviews[0]?.rpe).toBe(6);
  });
});

describe('previewAdjustment (REQ-F03-10)', () => {
  it('validates a proposed adjustment and simulates its diff without writing', async () => {
    const { services, fake } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');
    const writesBefore = fake.writes.length;

    const loaded = await loadEngineRecords(services);
    const preview = previewAdjustment(services, loaded, proposal);

    expect(preview.validation).toStrictEqual({ ok: true, violations: [] });
    expect(preview.diff?.weeks).toStrictEqual([
      { weekNo: 6, beforePlannedKm: 20, afterPlannedKm: 18 },
    ]);
    expect(fake.writes.length).toBe(writesBefore);
  });

  it('reports context_missing for a proposed adjustment when the plan is gone', async () => {
    const { services } = createSeededServices();
    const adjustment = makeAdjustment('reduce_volume', { id: sid(511) });
    const loaded = await loadEngineRecords(services);
    const withoutPlan = { ...loaded, plan: null };

    const preview = previewAdjustment(services, withoutPlan, adjustment);

    expect(preview.validation.ok).toBe(false);
    expect(preview.validation.violations.map((violation) => violation.code)).toContain(
      'context_missing',
    );
    expect(preview.diff).toBeNull();
  });
});

describe('acceptAdjustment (REQ-F03-4, AC-F03-3)', () => {
  it('applies the plan through applyAdjustment, writes a new plan version and accepts the record', async () => {
    clearAppliedInSession();
    const { services, fake } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');

    const loaded = await loadEngineRecords(services);
    const plan = loaded.plan;
    expect(plan).not.toBeNull();
    if (plan === null) {
      return;
    }
    const oracleContext: AdjustmentContext = buildAdjustmentContext(services, loaded, proposal.id);
    const oracle = applyAdjustment(plan, draftFromAdjustment(proposal), oracleContext);

    const result = await acceptAdjustment(services, proposal);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.diff).toStrictEqual(oracle.diff);
    }

    const plans = await loadPlanRows(services);
    expect(plans.map((entry) => entry.version)).toStrictEqual([2, 1]);
    const newest = plans[0];
    expect(newest?.id).not.toBe(plan.id);
    expect(newest?.updatedAt).toBe(TEST_NOW);
    expect(newest?.weeks).toStrictEqual(oracle.plan.weeks);
    expect(plans[1]?.weeks).toStrictEqual(plan.weeks);

    const stored = (await loadEngineRecords(services)).adjustments.find(
      (adjustment) => adjustment.id === proposal.id,
    );
    expect(stored?.status).toBe('accepted');
    expect(stored?.appliedAt).toBe(TEST_NOW);

    expect(appliedDiffFor(proposal.id)).toStrictEqual(oracle.diff);
    expect(fake.writes.some((entry) => entry.collection === 'plans')).toBe(true);
  });

  it('leaves the plan untouched and returns every violation code when the adjustment is invalid', async () => {
    const { services } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');
    const sibling = proposalOfType(run.adjustments, 'repeat_week');
    const accepted = await acceptAdjustment(services, proposal);
    expect(accepted.ok).toBe(true);

    // A second adjustment in the same 7 days is blocked by the engine's weekly limit, even
    // though it was proposed by the same engine run.
    const plansBefore = (await loadPlanRows(services)).length;
    const result = await acceptAdjustment(services, sibling);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.violations.map((violation) => violation.code)).toContain('weekly_limit');
      for (const violation of result.violations) {
        expect(typeof violation.code).toBe('string');
        expect(violation.code.length).toBeGreaterThan(0);
      }
    }
    expect((await loadPlanRows(services)).length).toBe(plansBefore);
  });

  it('refuses context_missing when the plan cannot be read, and not_proposed for a rejected record', async () => {
    const { services } = createSeededServices({ plan: null });
    const missing = await acceptAdjustment(services, makeAdjustment('reduce_volume'));
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.violations.map((violation) => violation.code)).toStrictEqual([
        'context_missing',
      ]);
    }

    const { services: full } = createSeededServices();
    const rejected = await acceptAdjustment(
      full,
      makeAdjustment('reduce_volume', { status: 'rejected' }),
    );
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.violations.map((violation) => violation.code)).toStrictEqual([
        'not_proposed',
      ]);
    }
  });

  it('a write failure leaves the adjustment proposed and writes no plan version', async () => {
    const { services, fake } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');

    // Fail only the plan write: the adapter rejects writes to `plans`.
    const originalWrite = services.adapter.write.bind(services.adapter);
    const failing: AppServices = {
      ...services,
      adapter: {
        ...services.adapter,
        write: async (collection, record) => {
          if (collection === 'plans') {
            throw new Error('storage full');
          }
          await originalWrite(collection, record);
        },
      },
    };

    await expect(acceptAdjustment(failing, proposal)).rejects.toThrow('storage full');

    const stored = (await loadEngineRecords(services)).adjustments.find(
      (adjustment) => adjustment.id === proposal.id,
    );
    expect(stored?.status).toBe('proposed');
    expect(stored?.appliedAt).toBeNull();
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([1]);
    expect(fake.writes.some((entry) => entry.collection === 'plans')).toBe(false);
  });
});

describe('rejectAdjustment (REQ-F03-5, AC-F03-4)', () => {
  it('sets the status to rejected and writes no plan', async () => {
    const { services, fake } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');
    const planWritesBefore = fake.writes.filter((entry) => entry.collection === 'plans').length;

    await rejectAdjustment(services, proposal);

    const stored = (await loadEngineRecords(services)).adjustments.find(
      (adjustment) => adjustment.id === proposal.id,
    );
    expect(stored?.status).toBe('rejected');
    expect(stored?.appliedAt).toBeNull();
    expect(fake.writes.filter((entry) => entry.collection === 'plans').length).toBe(
      planWritesBefore,
    );
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([1]);
  });
});

describe('undoLastAccepted (REQ-F03-5, AC-F03-4)', () => {
  it('restores the previous plan content as a new version and returns the adjustment to proposed', async () => {
    clearAppliedInSession();
    const { services } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');
    const before = await loadPlanRows(services);
    expect(before).toHaveLength(1);
    const original = before[0];
    expect(original).toBeDefined();
    if (original === undefined) {
      return;
    }

    const accepted = await acceptAdjustment(services, proposal);
    expect(accepted.ok).toBe(true);
    expect((await loadPlanRows(services)).map((plan) => plan.version)).toStrictEqual([2, 1]);

    const undone = await undoLastAccepted(services);

    expect(undone.ok).toBe(true);
    if (undone.ok) {
      expect(undone.adjustment.id).toBe(proposal.id);
      expect(undone.adjustment.status).toBe('proposed');
      expect(undone.adjustment.appliedAt).toBeNull();
      // The restored diff is the applied change seen from the other side.
      expect(undone.diff.weeks).toStrictEqual([
        { weekNo: 6, beforePlannedKm: 18, afterPlannedKm: 20 },
      ]);
    }

    const plans = await loadPlanRows(services);
    expect(plans.map((plan) => plan.version)).toStrictEqual([3, 2, 1]);
    const restored = plans[0];
    expect(restored?.weeks).toStrictEqual(original.weeks);
    expect(restored?.templateId).toBe(original.templateId);
    expect(restored?.inputHash).toBe(original.inputHash);
    expect(restored?.id).not.toBe(original.id);

    const stored = (await loadEngineRecords(services)).adjustments.find(
      (adjustment) => adjustment.id === proposal.id,
    );
    expect(stored?.status).toBe('proposed');
    expect(stored?.appliedAt).toBeNull();
  });

  it('uses the previous plans row after a reload (no in-memory AppliedAdjustment)', async () => {
    clearAppliedInSession();
    const { services } = createSeededServices();
    const run = await runEngine(services, null);
    const proposal = proposalOfType(run.adjustments, 'reduce_volume');
    const original = (await loadPlanRows(services))[0];
    expect(original).toBeDefined();
    if (original === undefined) {
      return;
    }
    const accepted = await acceptAdjustment(services, proposal);
    expect(accepted.ok).toBe(true);

    // Simulate a fresh page load: the in-memory AppliedAdjustment is gone.
    clearAppliedInSession();

    const undone = await undoLastAccepted(services);

    expect(undone.ok).toBe(true);
    const plans = await loadPlanRows(services);
    expect(plans[0]?.weeks).toStrictEqual(original.weeks);
    expect(plans.map((plan) => plan.version)).toStrictEqual([3, 2, 1]);
    if (undone.ok) {
      expect(undone.diff.weeks.length + undone.diff.sessions.length).toBeGreaterThan(0);
    }
  });

  it('reports no_accepted_adjustment when nothing was accepted', async () => {
    const { services } = createSeededServices();

    await expect(undoLastAccepted(services)).resolves.toStrictEqual({
      ok: false,
      reason: 'no_accepted_adjustment',
    });
  });

  it('reports no_previous_plan when only one plan row exists', async () => {
    const { services } = createSeededServices({
      adjustments: [
        makeAdjustment('reduce_volume', { id: sid(530), status: 'accepted', appliedAt: TEST_NOW }),
      ],
    });
    clearAppliedInSession();

    await expect(undoLastAccepted(services)).resolves.toStrictEqual({
      ok: false,
      reason: 'no_previous_plan',
    });
  });
});

describe('engine activity input and unchanged plan', () => {
  it('accepts a new activity argument without writing extra plan rows', async () => {
    const { services } = createSeededServices();
    const activity = makeActivity({ id: sid(210), localDate: '2026-12-05' });

    const run = await runEngine(services, activity);

    expect(run.advice.length).toBeGreaterThan(0);
    expect((await loadPlanRows(services)).length).toBe(1);
    expect(EngineResultError).toBeDefined();
  });
});
