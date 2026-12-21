/**
 * Phase 04 F06 QA acceptance — bite controls for the invariant checkers this
 * suite relies on (AC-F06-3 / AC-F06-5 exercise; the rebaseline is safety-critical,
 * so the checkers themselves are mutation-tested here).
 *
 * Each control mutates the *output* of a correct rebaseline in memory and proves
 * the corresponding checker reports it — the frozen-week, non-pace, future-pace and
 * envelope checkers cannot pass vacuously. No production file is touched, nothing
 * is written outside memory.
 */
import { describe, expect, it } from 'vitest';

import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import {
  IMPROVED_VDOT,
  copy,
  envelopeViolations,
  expectedPaceFor,
  frozenViolations,
  futurePaceViolations,
  isPast,
  json,
  nonPaceViolations,
  ownerPlan,
  runSessions,
  weekOf,
} from './helpers';

function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

/** A correct rebaseline used as the base of every mutant. */
function baseline(): { plan: Plan; newPlan: Plan; now: string } {
  const plan = ownerPlan();
  const now = midNow(plan);
  return { plan, newPlan: rebaselinePlan(plan, IMPROVED_VDOT, now).newPlan, now };
}

describe('bite controls — the frozen-week checker catches a moved past week', () => {
  it('the unmutated rebaseline is clean (the control is not vacuous)', () => {
    const { plan, newPlan, now } = baseline();
    expect(frozenViolations(plan, newPlan, now)).toEqual([]);
    expect(nonPaceViolations(plan, newPlan)).toEqual([]);
    expect(futurePaceViolations(plan, newPlan, IMPROVED_VDOT, now)).toEqual([]);
    expect(envelopeViolations(plan, newPlan, now)).toEqual([]);
  });

  it('a past week whose pace moved by one second is reported', () => {
    const { plan, newPlan, now } = baseline();
    const pastWeek = plan.weeks.find((week) => isPast(week, now));
    expect(pastWeek).toBeDefined();
    if (pastWeek === undefined) return;
    const mutant = copy(newPlan);
    const session = runSessions(weekOf(mutant, pastWeek.weekNo))[0];
    const target = session.targets[0];
    target.paceSecPerKm = (target.paceSecPerKm ?? 0) + 1;

    expect(frozenViolations(plan, mutant, now)).toContainEqual(
      expect.stringContaining(`past week ${pastWeek.weekNo}`),
    );
  });

  it('a past week whose plannedKm or session id moved is reported', () => {
    const { plan, newPlan, now } = baseline();
    const pastWeek = plan.weeks.find((week) => isPast(week, now));
    if (pastWeek === undefined) throw new Error('QA fixture problem: no past week');

    const kmMutant = copy(newPlan);
    weekOf(kmMutant, pastWeek.weekNo).plannedKm += 0.1;
    expect(frozenViolations(plan, kmMutant, now)).not.toEqual([]);

    const idMutant = copy(newPlan);
    weekOf(idMutant, pastWeek.weekNo).sessions[0].id =
      `${weekOf(idMutant, pastWeek.weekNo).sessions[0].id.slice(0, -1)}Z`;
    expect(frozenViolations(plan, idMutant, now)).not.toEqual([]);
  });

  it('a future week kept at the old pace is reported by the future-pace checker', () => {
    const { plan, newPlan, now } = baseline();
    const repriced = plan.weeks.find(
      (week) =>
        !isPast(week, now) &&
        runSessions(week).some((session) =>
          session.targets.some((target) => {
            const expected = expectedPaceFor(target.label, IMPROVED_VDOT);
            return expected !== null && expected !== target.paceSecPerKm;
          }),
        ),
    );
    expect(repriced, 'QA fixture problem: no future week changes pace').toBeDefined();
    if (repriced === undefined) return;

    const mutant = copy(newPlan);
    const original = runSessions(weekOf(plan, repriced.weekNo))[0];
    const moved = runSessions(weekOf(mutant, repriced.weekNo))[0];
    for (const [index, target] of original.targets.entries()) {
      const expected = expectedPaceFor(target.label, IMPROVED_VDOT);
      if (expected === null || expected === target.paceSecPerKm) continue;
      moved.targets[index].paceSecPerKm = target.paceSecPerKm;
    }

    expect(futurePaceViolations(plan, mutant, IMPROVED_VDOT, now).length).toBeGreaterThan(0);
  });

  it('a goal target that a rebaseline "helpfully" re-priced is reported', () => {
    const { plan, newPlan, now } = baseline();
    const futureWeek = plan.weeks.find((week) => !isPast(week, now));
    if (futureWeek === undefined) throw new Error('QA fixture problem: no future week');

    // A plan whose future week carries only a `goal` target: a correct rebaseline
    // leaves it alone, so this pair is the clean baseline of the control.
    const before = copy(newPlan);
    for (const session of runSessions(weekOf(before, futureWeek.weekNo))) {
      session.targets = [{ label: 'goal', paceSecPerKm: 343 }];
    }

    const clean = copy(before);
    expect(futurePaceViolations(before, clean, IMPROVED_VDOT, now)).toEqual([]);

    const rePriced = copy(before);
    for (const session of runSessions(weekOf(rePriced, futureWeek.weekNo))) {
      session.targets = [{ label: 'goal', paceSecPerKm: 300 }];
    }
    expect(futurePaceViolations(before, rePriced, IMPROVED_VDOT, now).length).toBeGreaterThan(0);
  });

  it('a distance, title or date that moved is reported by the non-pace checker', () => {
    const { plan, newPlan } = baseline();
    for (const mutate of [
      (mutant: Plan) => {
        weekOf(mutant, 20).sessions[0].plannedDistanceM += 100;
      },
      (mutant: Plan) => {
        weekOf(mutant, 20).sessions[0].title = 'QA moved title';
      },
      (mutant: Plan) => {
        weekOf(mutant, 20).sessions[0].date = '2030-12-31';
      },
      (mutant: Plan) => {
        weekOf(mutant, 20).phase = 'peak';
      },
      (mutant: Plan) => {
        weekOf(mutant, 20).isRecovery = !weekOf(mutant, 20).isRecovery;
      },
    ]) {
      const mutant = copy(newPlan);
      mutate(mutant);
      expect(nonPaceViolations(plan, mutant), String(mutate)).not.toEqual([]);
    }
  });

  it('an envelope mutant (version not bumped, updatedAt stale, id changed) is reported', () => {
    const { plan, newPlan, now } = baseline();
    for (const mutate of [
      (mutant: Plan) => {
        mutant.version = plan.version;
      },
      (mutant: Plan) => {
        mutant.updatedAt = plan.updatedAt;
      },
      (mutant: Plan) => {
        mutant.id = '00000000000000000000000000';
      },
      (mutant: Plan) => {
        mutant.inputHash = 'fnv1a32:00000000';
      },
      (mutant: Plan) => {
        mutant.weeks = mutant.weeks.slice(0, -1);
      },
      (mutant: Plan) => {
        mutant.weeks = [...mutant.weeks].reverse();
      },
    ]) {
      const mutant = copy(newPlan);
      mutate(mutant);
      expect(envelopeViolations(plan, mutant, now), String(mutate)).not.toEqual([]);
    }
  });

  it('the mutants are in-memory only: the fixture plan never changes', () => {
    const plan = ownerPlan();
    const snapshot = json(plan);
    const { newPlan } = baseline();
    copy(newPlan).version = 999;
    expect(json(plan)).toBe(snapshot);
  });
});
