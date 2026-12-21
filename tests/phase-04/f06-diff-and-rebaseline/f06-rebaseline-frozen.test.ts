/**
 * Phase 04 F06 QA acceptance — the frozen-week rule and the `now` boundaries
 * (AC-F06-3, AC-F06-6; REQ-F06-4, REQ-F06-6).
 *
 * Written from the feature card before reading
 * `packages/planner/src/{diff,rebaseline}.ts`: a week is **past** when
 * `PlanWeek.startDate <= now` (the in-progress week included) and **future** when
 * `startDate > now`; past weeks come back byte-identical and never appear in the
 * diff; future weeks re-resolve every VDOT-derived target from `newVdot` and keep
 * `goal` / `current_race` targets untouched; after the race nothing in the weeks
 * changes while `version`/`updatedAt` still move; before the first week every week
 * is re-paced.
 *
 * Deterministic: fixed fixtures from the shipped template, no clock, no network.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans } from '../../../packages/planner/src/diff';
import { rebaselinePlan } from '../../../packages/planner/src/rebaseline';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import {
  IMPROVED_VDOT,
  LOWER_VDOT,
  OWNER_NOW,
  addDays,
  copy,
  deepFreeze,
  envelopeViolations,
  expectedChangedWeekNos,
  expectedPaceFor,
  frozenViolations,
  futurePaceViolations,
  futureWeeks,
  isPast,
  json,
  nonPaceViolations,
  ownerPlan,
  pastWeeks,
  runSessions,
  weekOf,
} from './helpers';

/** `now` in the middle of the plan: the Monday the 15th week starts. */
function midNow(plan: Plan): string {
  return plan.weeks[14].startDate;
}

describe('AC-F06-3 — the headline rule: rebaselinePlan never changes past weeks', () => {
  it('keeps every week with startDate <= now byte-identical and out of the diff', () => {
    const plan = ownerPlan();
    const past = pastWeeks(plan, midNow(plan));
    expect(past.length, 'the mid-plan `now` must leave past weeks').toBeGreaterThan(0);
    expect(futureWeeks(plan, midNow(plan)).length, 'and future weeks').toBeGreaterThan(0);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    expect(frozenViolations(plan, newPlan, midNow(plan))).toEqual([]);
    for (const week of past) {
      expect(json(weekOf(newPlan, week.weekNo)), `week ${week.weekNo}`).toBe(json(week));
      expect(diff.changedWeeks.map((entry) => entry.weekNo)).not.toContain(week.weekNo);
    }
  });

  it('the diff of the pair reports exactly the future weeks whose paces move', () => {
    const plan = ownerPlan();
    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual(
      expectedChangedWeekNos(plan, IMPROVED_VDOT, midNow(plan)),
    );
    expect(diff.changedWeeks.length).toBeGreaterThan(0);
    expect(json(diff)).toBe(json(diffPlans(plan, newPlan)));
  });

  it('every future week re-resolves the six VDOT tokens from newVdot (improved)', () => {
    const plan = ownerPlan();
    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    expect(futurePaceViolations(plan, newPlan, IMPROVED_VDOT, midNow(plan))).toEqual([]);
  });

  it('a lower newVdot re-prices the future weeks the other way and still freezes the past', () => {
    const plan = ownerPlan();
    const { newPlan, diff } = rebaselinePlan(plan, LOWER_VDOT, midNow(plan));

    expect(frozenViolations(plan, newPlan, midNow(plan))).toEqual([]);
    expect(futurePaceViolations(plan, newPlan, LOWER_VDOT, midNow(plan))).toEqual([]);
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual(
      expectedChangedWeekNos(plan, LOWER_VDOT, midNow(plan)),
    );

    // A lower VDOT is slower: the future `easy_slow` paces must not get faster.
    const easier = (target: string) => expectedPaceFor(target, LOWER_VDOT);
    for (const week of futureWeeks(plan, midNow(plan))) {
      const before = runSessions(week).flatMap((session) => session.targets);
      const after = runSessions(weekOf(newPlan, week.weekNo)).flatMap((session) => session.targets);
      for (const [index, target] of before.entries()) {
        const expected = easier(target.label);
        if (expected === null) continue;
        expect(after[index].paceSecPerKm).toBe(expected);
        expect(after[index].paceSecPerKm as number).toBeGreaterThanOrEqual(
          target.paceSecPerKm as number,
        );
      }
    }
  });

  it('keeps every non-pace field and the week order untouched on both sides of now', () => {
    const plan = ownerPlan();
    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));

    expect(nonPaceViolations(plan, newPlan)).toEqual([]);
    expect(newPlan.weeks.map((week) => week.weekNo)).toEqual(plan.weeks.map((week) => week.weekNo));
  });

  it('honours a `now` inside a week: the in-progress week is history', () => {
    const plan = ownerPlan();
    // A date two days after a future week's Monday is still inside that week, so
    // the week that contains it (startDate <= now) stays frozen.
    const week15Start = weekOf(plan, 15).startDate;
    const insideWeek15 = addDays(week15Start, 2);

    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, insideWeek15);

    expect(frozenViolations(plan, newPlan, insideWeek15)).toEqual([]);
    expect(json(weekOf(newPlan, 15))).toBe(json(weekOf(plan, 15)));
  });
});

describe('AC-F06-3 / AC-F06-6 — `now` boundaries', () => {
  it('now exactly equal to a week startDate freezes that week and leaves the next one future', () => {
    const plan = ownerPlan();
    const boundary = weekOf(plan, 10).startDate;

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, boundary);

    expect(isPast(weekOf(plan, 10), boundary)).toBe(true);
    expect(isPast(weekOf(plan, 11), boundary)).toBe(false);
    expect(json(weekOf(newPlan, 10))).toBe(json(weekOf(plan, 10)));
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).not.toContain(10);
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual(
      expectedChangedWeekNos(plan, IMPROVED_VDOT, boundary),
    );
    expect(frozenViolations(plan, newPlan, boundary)).toEqual([]);
  });

  it('now one day before a week startDate leaves that week future (re-priced)', () => {
    const plan = ownerPlan();
    const boundary = addDays(weekOf(plan, 10).startDate, -1);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, boundary);

    expect(isPast(weekOf(plan, 10), boundary)).toBe(false);
    const changedWeekNos = diff.changedWeeks.map((entry) => entry.weekNo);
    expect(changedWeekNos).toEqual(expectedChangedWeekNos(plan, IMPROVED_VDOT, boundary));
    expect(changedWeekNos).toContain(10);
    expect(futurePaceViolations(plan, newPlan, IMPROVED_VDOT, boundary)).toEqual([]);
    expect(frozenViolations(plan, newPlan, boundary)).toEqual([]);
  });

  it('now one day after a week startDate freezes the whole week (not only its Monday)', () => {
    const plan = ownerPlan();
    const boundary = addDays(weekOf(plan, 10).startDate, 1);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, boundary);

    expect(json(weekOf(newPlan, 10))).toBe(json(weekOf(plan, 10)));
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).not.toContain(10);
  });

  it('now on the plan start minus one day re-paces all weeks', () => {
    const plan = ownerPlan();
    const beforeStart = addDays(plan.weeks[0].startDate, -1);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, beforeStart);

    expect(pastWeeks(plan, beforeStart)).toEqual([]);
    expect(futureWeeks(plan, beforeStart)).toHaveLength(plan.weeks.length);
    expect(frozenViolations(plan, newPlan, beforeStart)).toEqual([]);
    expect(futurePaceViolations(plan, newPlan, IMPROVED_VDOT, beforeStart)).toEqual([]);
    expect(diff.changedWeeks.map((entry) => entry.weekNo)).toEqual(
      expectedChangedWeekNos(plan, IMPROVED_VDOT, beforeStart),
    );
    // Every future week is re-paced: a week may only be absent from the diff when
    // the re-resolved paces equal the ones it already carries (e.g. a week whose
    // targets are all `goal`, which the 3-argument contract leaves untouched).
    const changedWeekNos = diff.changedWeeks.map((entry) => entry.weekNo);
    for (const week of plan.weeks) {
      const mustChange = expectedChangedWeekNos(plan, IMPROVED_VDOT, beforeStart).includes(
        week.weekNo,
      );
      expect(changedWeekNos.includes(week.weekNo), `week ${week.weekNo}`).toBe(mustChange);
    }
    expect(changedWeekNos.length).toBeGreaterThan(0);
    expect(diff.identical).toBe(false);
  });

  it('AC-F06-6 — now on the last week Sunday changes nothing in the weeks but bumps version/updatedAt', () => {
    const plan = ownerPlan();
    const lastStart = plan.weeks[plan.weeks.length - 1].startDate;
    const lastSunday = addDays(lastStart, 6);

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, lastSunday);

    expect(futureWeeks(plan, lastSunday)).toEqual([]);
    expect(frozenViolations(plan, newPlan, lastSunday)).toEqual([]);
    expect(json(newPlan.weeks)).toBe(json(plan.weeks));
    expect(diff.identical).toBe(true);
    expect(diff.changedWeeks).toEqual([]);
    expect(newPlan.version).toBe(plan.version + 1);
    expect(newPlan.updatedAt).toBe(`${lastSunday}T00:00:00.000Z`);
    expect(envelopeViolations(plan, newPlan, lastSunday)).toEqual([]);
  });

  it('AC-F06-6 — a rebaseline after the race date changes nothing in the weeks either', () => {
    const plan = ownerPlan();
    const afterRace = '2030-01-01';

    const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, afterRace);

    expect(json(newPlan.weeks)).toBe(json(plan.weeks));
    expect(diff.identical).toBe(true);
    expect(newPlan.version).toBe(plan.version + 1);
    expect(newPlan.updatedAt).toBe(`${afterRace}T00:00:00.000Z`);
  });
});

describe('AC-F06-3 — purity of the rebaseline call', () => {
  it('never mutates its input plan (a deeply frozen plan is accepted and unchanged)', () => {
    const plan = ownerPlan();
    const snapshot = json(plan);
    const frozen = deepFreeze(copy(plan));

    const { newPlan } = rebaselinePlan(frozen, IMPROVED_VDOT, midNow(plan));

    expect(json(plan)).toBe(snapshot);
    expect(json(frozen)).toBe(snapshot);
    expect(newPlan).not.toBe(frozen);
    expect(newPlan.weeks[0]).not.toBe(frozen.weeks[0]);
    expect(newPlan.weeks[0].sessions[0]).not.toBe(frozen.weeks[0].sessions[0]);
  });

  it('is idempotent in paces for the same newVdot and now (only version/updatedAt move)', () => {
    const plan = ownerPlan();
    const first = rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan)).newPlan;
    const second = rebaselinePlan(first, IMPROVED_VDOT, midNow(plan)).newPlan;

    expect(json(second.weeks)).toBe(json(first.weeks));
    expect(second.version).toBe(first.version + 1);
    expect(second.updatedAt).toBe(first.updatedAt);
  });

  it('leaves no state behind: the owner plan regenerates byte-identically afterwards', () => {
    expect(json(ownerPlan())).toBe(json(ownerPlan()));
    const plan = ownerPlan();
    const snapshot = json(plan);
    rebaselinePlan(plan, IMPROVED_VDOT, midNow(plan));
    expect(json(plan)).toBe(snapshot);
    expect(json(ownerPlan())).toBe(snapshot);
  });

  it('does not touch the owner plan start date or its week count (fixture sanity)', () => {
    const plan: Plan = ownerPlan();
    expect(plan.weeks[0].startDate).toBe(OWNER_NOW);
    expect(plan.weeks).toHaveLength(30);
  });
});
