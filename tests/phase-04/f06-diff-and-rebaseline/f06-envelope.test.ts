/**
 * Phase 04 F06 QA acceptance — the `newPlan` envelope (AC-F06-5; REQ-F06-8,
 * REQ-F06-9 / DR-50 §A10).
 *
 * Written from the feature card before reading
 * `packages/planner/src/{diff,rebaseline}.ts`: `id`, `schemaVersion`, `createdAt`,
 * `deletedAt`, `templateId` and `inputHash` come back verbatim; `version` is
 * `plan.version + 1` (no ceiling, only a past-`Number.MAX_SAFE_INTEGER` increment
 * throws); `updatedAt` is `${now}T00:00:00.000Z`; the weeks keep their order and
 * count; `newPlan` is validated with `planSchema`; `diff` is `diffPlans(plan, newPlan)`.
 *
 * Deterministic: fixed fixtures, no clock, no network.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../packages/planner/src/diff';
import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import { planSchema } from '../../../packages/shared/src/domain/plan';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import { IMPROVED_VDOT, copy, envelopeViolations, json, ownerPlan, weekOf } from './helpers';

function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

describe('AC-F06-5 — the Plan envelope of a rebaseline', () => {
  it('keeps every identity field verbatim and bumps version/updatedAt', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(newPlan.id).toBe(plan.id);
    expect(newPlan.schemaVersion).toBe(plan.schemaVersion);
    expect(newPlan.createdAt).toBe(plan.createdAt);
    expect(newPlan.deletedAt).toBe(plan.deletedAt);
    expect(newPlan.templateId).toBe(plan.templateId);
    expect(newPlan.inputHash).toBe(plan.inputHash);
    expect(newPlan.version).toBe(plan.version + 1);
    expect(newPlan.updatedAt).toBe(`${now}T00:00:00.000Z`);
    expect(envelopeViolations(plan, newPlan, now)).toEqual([]);
  });

  it('keeps the week count and order and is a valid Plan per planSchema', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(newPlan.weeks).toHaveLength(plan.weeks.length);
    expect(newPlan.weeks.map((week) => week.weekNo)).toEqual(plan.weeks.map((week) => week.weekNo));
    const parsed = planSchema.safeParse(newPlan);
    expect(parsed.success, JSON.stringify(parsed.success ? {} : parsed.error.issues)).toBe(true);
  });

  it('returns diff === diffPlans(plan, newPlan)', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(json(diff)).toBe(json(diffPlans(plan, newPlan)));
    expect(diff.changedWeeks).toEqual(diffPlans(plan, newPlan).changedWeeks);
  });

  it('returns a new object graph, never the input plan', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);

    expect(newPlan).not.toBe(plan);
    expect(newPlan.weeks).not.toBe(plan.weeks);
    expect(newPlan.weeks[0]).not.toBe(plan.weeks[0]);
    expect(newPlan.weeks[0].sessions[0]).not.toBe(plan.weeks[0].sessions[0]);
    expect(newPlan.weeks[0].sessions[0].targets[0]).not.toBe(plan.weeks[0].sessions[0].targets[0]);
    // A mutated result must not write through to the input.
    newPlan.weeks[0].plannedKm = 999;
    newPlan.weeks[0].sessions[0].title = 'QA write-through probe';
    newPlan.version = 999;
    expect(plan.weeks[0].plannedKm).not.toBe(999);
    expect(plan.weeks[0].sessions[0].title).not.toBe('QA write-through probe');
    expect(plan.version).toBe(1);
  });

  it('increments version at a large value and only throws past Number.MAX_SAFE_INTEGER', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const large = copy(plan);
    large.version = 1_000_000;
    expect(rebaselinePlan(large, IMPROVED_VDOT, now).newPlan.version).toBe(1_000_001);

    const top = copy(plan);
    top.version = Number.MAX_SAFE_INTEGER - 1;
    expect(rebaselinePlan(top, IMPROVED_VDOT, now).newPlan.version).toBe(Number.MAX_SAFE_INTEGER);

    const over = copy(plan);
    over.version = Number.MAX_SAFE_INTEGER;

    let error: unknown;
    try {
      rebaselinePlan(over, IMPROVED_VDOT, now);
    } catch (caught) {
      error = caught;
    }
    expect(error, 'a version past Number.MAX_SAFE_INTEGER must throw').toBeInstanceOf(Error);
  });

  it('rejects a non-number version as a structural input error, never a TypeError', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    for (const version of ['1', null, undefined, Symbol('version')]) {
      const broken = copy(plan) as unknown as Record<string, unknown>;
      broken.version = version;
      let error: unknown;
      try {
        rebaselinePlan(broken as unknown as Plan, IMPROVED_VDOT, now);
      } catch (caught) {
        error = caught;
      }
      expect(error, `version ${String(version)}`).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
    }
  });

  it('the rebaselined plan keeps every week and session id stable', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, now);
    const ids = (target: Plan) => target.weeks.flatMap((week) => week.sessions.map((s) => s.id));

    expect(ids(newPlan)).toEqual(ids(plan));
    expect(weekOf(newPlan, 1).startDate).toBe(weekOf(plan, 1).startDate);
  });
});
