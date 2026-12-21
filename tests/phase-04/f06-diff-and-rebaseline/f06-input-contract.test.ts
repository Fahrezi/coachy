/**
 * Phase 04 F06 QA acceptance — the fail-closed input matrix (AC-F06-8; REQ-F06-9).
 *
 * Written from the feature card before reading
 * `packages/planner/src/{diff,rebaseline}.ts`: every invalid input fails closed with a
 * `RangeError` naming the argument and the value — a `typeof` check first (`B-03-06`),
 * **never** a `TypeError` — and a model `RangeError` (`trainingPaces`) propagates
 * untouched (no clamp, `B-03-03`). Inputs are never mutated, not even on the error
 * path. Security: labels are data only (`<script>` / control characters are rejected
 * by the grammar, never evaluated or stripped).
 *
 * Deterministic: fixed fixtures, no clock, no network.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../packages/planner/src/diff';
import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import { IMPROVED_VDOT, copy, json, ownerPlan, runSessions, weekOf } from './helpers';

const IMPROVED = IMPROVED_VDOT;

function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

/** Run a call that must throw; returns the thrown value (never `undefined`). */
function thrown(call: () => unknown): unknown {
  try {
    call();
  } catch (error) {
    return error;
  }
  throw new Error('QA: expected the call to throw, but it returned');
}

describe('AC-F06-8 — invalid `now` fails closed with a RangeError naming the argument', () => {
  const invalidNows: ReadonlyArray<readonly [string, unknown]> = [
    ['empty string', ''],
    ['not a date', 'not-a-date'],
    ['impossible month', '2026-13-01'],
    ['impossible day', '2026-02-30'],
    ['timestamp form', '2026-11-23T00:00:00Z'],
    ['padded date', ' 2026-11-23'],
    ['number', 20_261_123],
    ['null', null],
    ['undefined', undefined],
    ['Symbol', Symbol('now')],
    ['object', { now: '2026-11-23' }],
  ];

  it.each(invalidNows)('now = %s', (_label, now) => {
    const plan = ownerPlan();
    const snapshot = json(plan);

    const error = thrown(() => rebaselinePlan(plan, IMPROVED, now as string));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect((error as Error).message).toMatch(/now/i);
    expect(json(plan)).toBe(snapshot);
  });
});

describe('AC-F06-8 — invalid `newVdot` fails closed with a RangeError naming the argument', () => {
  const invalidVdots: ReadonlyArray<readonly [string, unknown]> = [
    ['zero', 0],
    ['negative', -1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['numeric string', '32'],
    ['null', null],
    ['undefined', undefined],
    ['Symbol', Symbol('vdot')],
    ['boolean', true],
    ['array', [32]],
  ];

  it.each(invalidVdots)('newVdot = %s', (_label, newVdot) => {
    const plan = ownerPlan();
    const snapshot = json(plan);

    const error = thrown(() => rebaselinePlan(plan, newVdot as number, midNow(plan)));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect((error as Error).message).toMatch(/vdot/i);
    expect(json(plan)).toBe(snapshot);
  });
});

describe('AC-F06-8 — a plan that is not a Plan shape fails closed', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'plan'],
    ['empty object', {}],
    ['missing weeks', { weeks: undefined }],
    ['weeks not an array', { weeks: {} }],
    ['empty weeks', { weeks: [] }],
  ] as ReadonlyArray<readonly [string, unknown]>)('plan = %s', (_label, plan) => {
    const error = thrown(() => rebaselinePlan(plan as Plan, IMPROVED, '2027-03-01'));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect((error as Error).message).toMatch(/plan/i);
  });

  it('a deep copy of a real plan stripped of its weeks is a RangeError naming `plan`', () => {
    const plan = copy(ownerPlan()) as unknown as Record<string, unknown>;
    delete plan.weeks;

    const error = thrown(() => rebaselinePlan(plan as unknown as Plan, IMPROVED, '2027-03-01'));

    expect(error).toBeInstanceOf(RangeError);
    expect((error as Error).message).toMatch(/plan/i);
  });
});

describe('AC-F06-8 — an invalid week startDate is a RangeError, never a TypeError', () => {
  it.each([
    ['impossible day', '2026-02-30'],
    ['not a date', 'qa-not-a-date'],
    ['empty', ''],
  ])('startDate = %s', (_label, startDate) => {
    const plan = copy(ownerPlan());
    weekOf(plan, 5).startDate = startDate as string;

    const error = thrown(() => rebaselinePlan(plan, IMPROVED, midNow(plan)));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect((error as Error).message).toMatch(/startDate/i);
  });
});

describe('AC-F06-8 — a model RangeError propagates untouched (no clamp)', () => {
  it('an unphysical newVdot makes trainingPaces throw and the RangeError reaches the caller', () => {
    const plan = ownerPlan();
    const now = midNow(plan);

    // Positive and finite, so it passes the argument check; the fitness model is
    // what rejects it. The planner must not clamp on the model's behalf.
    for (const newVdot of [1e9, 1e12]) {
      const error = thrown(() => rebaselinePlan(plan, newVdot, now));
      expect(error, `newVdot ${newVdot}`).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
    }
  });

  it('an offset that pushes a pace outside [1, 3600] is a RangeError, not a clamp', () => {
    const plan = copy(ownerPlan());
    const now = midNow(plan);
    const session = runSessions(weekOf(plan, 16))[0];
    session.targets = [{ label: 'rep-600s', paceSecPerKm: 200 }];
    expect(parsePaceToken('rep-600s')).not.toBeNull();

    const error = thrown(() => rebaselinePlan(plan, 85, now));

    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
  });
});

describe('AC-F06-8 — hostile labels are rejected by the grammar, never evaluated', () => {
  it.each([
    ['script payload', '<script>alert(1)</script>'],
    ['eval payload', 'eval("1")'],
    ['control character', 'easy_slow\u0000'],
    ['offset above the grammar', 'threshold+601s'],
    ['unknown token', 'sprint'],
    ['empty', ''],
  ])('label %s → RangeError, inputs untouched', (_label, payload) => {
    const plan = copy(ownerPlan());
    const now = midNow(plan);
    const session = runSessions(weekOf(plan, 16))[0];
    session.targets = [{ label: payload, paceSecPerKm: 300 }];
    const snapshot = json(plan);

    const error = thrown(() => rebaselinePlan(plan, IMPROVED, now));

    expect(parsePaceToken(payload)).toBeNull();
    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect((error as Error).message).toContain(payload.slice(0, 5));
    expect(json(plan)).toBe(snapshot);
  });
});

describe('AC-F06-8 — a plan that fails `planSchema` fails closed naming `plan`', () => {
  it.each([
    ['version 0', (plan: Plan) => ((plan as unknown as Record<string, unknown>).version = 0)],
    ['negative plannedKm', (plan: Plan) => (weekOf(plan, 3).plannedKm = -1)],
    [
      'pace out of bounds',
      (plan: Plan) => {
        const session = runSessions(weekOf(plan, 3))[0];
        session.targets = [{ label: 'goal', paceSecPerKm: 0 }];
      },
    ],
    [
      'strength session without a template',
      (plan: Plan) => {
        const strength = weekOf(plan, 3).sessions.find((session) => session.slot === 'strength');
        if (strength === undefined) throw new Error('QA fixture problem: no strength session');
        strength.strengthTemplate = null;
      },
    ],
    [
      'missing templateId',
      (plan: Plan) => delete (plan as unknown as Record<string, unknown>).templateId,
    ],
  ] as ReadonlyArray<readonly [string, (plan: Plan) => void]>)(
    '%s is a RangeError naming the plan argument, never a TypeError',
    (_label, mutate) => {
      const plan = copy(ownerPlan());
      mutate(plan);

      const error = thrown(() => rebaselinePlan(plan, IMPROVED, midNow(plan)));

      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
      expect((error as Error).message).toMatch(/plan/i);
    },
  );
});

describe('AC-F06-8 — `diffPlans` fails closed on a non-Plan argument (REQ-F06-9)', () => {
  it.each([
    ['a = null', null, 'a'],
    ['a = undefined', undefined, 'a'],
    ['a = 42', 42, 'a'],
    ['b = null', null, 'b'],
    ['b = 42', 42, 'b'],
  ] as ReadonlyArray<readonly [string, unknown, string]>)(
    '%s is a RangeError naming the argument',
    (_label, broken, argument) => {
      const plan = ownerPlan();
      const error =
        argument === 'a'
          ? thrown(() => diffPlans(broken as Plan, plan))
          : thrown(() => diffPlans(plan, broken as Plan));

      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
      expect((error as Error).message).toMatch(new RegExp(`\\b${argument}\\b`));
    },
  );

  it('a plan whose weeks are not an array, or whose week has no sessions, is a RangeError', () => {
    const plan = ownerPlan();
    const noWeeks = copy(plan) as unknown as Record<string, unknown>;
    delete noWeeks.weeks;
    expect(thrown(() => diffPlans(noWeeks as unknown as Plan, plan))).toBeInstanceOf(RangeError);

    const brokenWeek = copy(plan) as unknown as { weeks: Array<Record<string, unknown>> };
    brokenWeek.weeks[2] = { weekNo: 3, phase: 'base' };
    expect(thrown(() => diffPlans(brokenWeek as unknown as Plan, plan))).toBeInstanceOf(RangeError);
  });

  it('is deterministic and pure on its error path (inputs untouched)', () => {
    const plan = ownerPlan();
    const snapshot = json(plan);
    thrown(() => diffPlans(plan, null as unknown as Plan));
    expect(json(plan)).toBe(snapshot);
  });
});

describe('AC-F06-8 — the error path never mutates the input plan', () => {
  it('a failed rebaseline leaves the plan byte-identical', () => {
    const plan = ownerPlan();
    const snapshot = json(plan);

    thrown(() => rebaselinePlan(plan, IMPROVED, 'qa-not-a-date'));
    thrown(() => rebaselinePlan(plan, -1, midNow(plan)));
    thrown(() => rebaselinePlan(null as unknown as Plan, IMPROVED, midNow(plan)));

    expect(json(plan)).toBe(snapshot);
  });

  it('a failed label resolution also leaves the plan byte-identical', () => {
    const plan = copy(ownerPlan());
    const now = midNow(plan);
    runSessions(weekOf(plan, 18))[0].targets = [{ label: 'qa-bogus', paceSecPerKm: 300 }];
    const snapshot = json(plan);

    thrown(() => rebaselinePlan(plan, IMPROVED, now));

    expect(json(plan)).toBe(snapshot);
  });
});
