/**
 * Phase 04 F04 QA acceptance — phases, recovery weeks and the taper
 * (AC-F04-4, AC-F04-5, REQ-F04-3).
 *
 * Written from the feature card before reading the implementation: the last
 * `taperWeeks` weeks are `taper`, the remaining weeks split over the non-taper
 * template phases proportionally (largest remainder, declaration order), recovery
 * weeks are every `recoveryWeekEvery`-th week that is not a taper week and carry
 * the previous non-recovery week × `recoveryWeekFactor` within the 0.1 km
 * rounding.
 */
import { describe, expect, it } from 'vitest';

import { planSchema } from '../../../packages/shared/src/domain/plan';

import {
  WEEKLY,
  generate,
  mutableCopy,
  recoveryViolations,
  runSessions,
  taperViolations,
  templateWithConstraint,
  week,
} from './helpers';

/** REQ-F04-3: proportional allocation with the largest remainder, declaration order. */
function expectedPhaseCounts(
  totalWeeks: number,
  taperWeeks: number,
  fractions: ReadonlyArray<readonly [string, number]>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  // The last `taperWeeks` weeks are taper by rule, so the taper phase takes no
  // share of the proportional allocation.
  const positive = fractions.filter(([name, fraction]) => fraction > 0 && name !== 'taper');
  const remaining = totalWeeks - taperWeeks;
  const fractionSum = positive.reduce((sum, [, fraction]) => sum + fraction, 0);

  const shares = positive.map(([name, fraction]) => {
    const exact = (remaining * fraction) / fractionSum;
    const floor = Math.floor(exact);
    counts[name] = floor;
    return { name, remainder: exact - floor };
  });
  let left = remaining - Object.values(counts).reduce((sum, value) => sum + value, 0);
  const ordered = [...shares].sort((a, b) => b.remainder - a.remainder);
  for (const share of ordered) {
    if (left <= 0) break;
    counts[share.name] += 1;
    left -= 1;
  }
  if (taperWeeks > 0) counts.taper = taperWeeks;
  return counts;
}

/** The phase of each week, run-length encoded, e.g. `['base', 14], ['build', 10]`. */
function phaseRuns(phases: readonly string[]): Array<[string, number]> {
  const runs: Array<[string, number]> = [];
  for (const phase of phases) {
    const last = runs.at(-1);
    if (last !== undefined && last[0] === phase) last[1] += 1;
    else runs.push([phase, 1]);
  }
  return runs;
}

describe('AC-F04-5 — the taper is the last three weeks and the plan ends at the race week', () => {
  const { plan } = generate();

  it('has phase taper exactly in weeks 28, 29 and 30', () => {
    expect(
      plan.weeks.filter((entry) => entry.phase === 'taper').map((entry) => entry.weekNo),
    ).toEqual([28, 29, 30]);
    expect(taperViolations(plan, 3)).toEqual([]);
  });

  it('every earlier week is base, build or peak', () => {
    for (const entry of plan.weeks.filter((item) => item.weekNo <= 27)) {
      expect(['base', 'build', 'peak'], `week ${entry.weekNo}`).toContain(entry.phase);
    }
  });

  it('splits the non-taper weeks proportionally in declaration order', () => {
    expect(phaseRuns(plan.weeks.map((entry) => entry.phase))).toEqual([
      ['base', 14],
      ['build', 10],
      ['peak', 3],
      ['taper', 3],
    ]);
    expect(
      expectedPhaseCounts(30, 3, [
        ['base', 0.5],
        ['build', 0.35],
        ['peak', 0.1],
        ['taper', 0.05],
      ]),
    ).toEqual({ base: 14, build: 10, peak: 3, taper: 3 });
  });

  it('holds the same split for a 26-week horizon', () => {
    const shorter = generate({ now: '2026-12-17' }).plan;
    expect(shorter.weeks).toHaveLength(26);
    expect(taperViolations(shorter, 3)).toEqual([]);
    expect(phaseRuns(shorter.weeks.map((entry) => entry.phase))).toEqual([
      ['base', 12],
      ['build', 9],
      ['peak', 2],
      ['taper', 3],
    ]);
  });

  it('honours taperWeeks = 0 (no taper week at all)', () => {
    const template = templateWithConstraint('taperWeeks', 0, (doc) => {
      const phases = doc.phases as Array<Record<string, unknown>>;
      phases[3].fraction = 0;
      phases[0].fraction = 0.55;
      phases[1].fraction = 0.35;
      phases[2].fraction = 0.1;
    });
    const { plan: noTaper } = generate({ template });

    expect(noTaper.weeks).toHaveLength(30);
    expect(noTaper.weeks.some((entry) => entry.phase === 'taper')).toBe(false);
    expect(taperViolations(noTaper, 0)).toEqual([]);
    expect(planSchema.safeParse(noTaper).success).toBe(true);
  });

  it('gives a zero-fraction phase zero weeks', () => {
    const template = templateWithConstraint('taperWeeks', 2, (doc) => {
      const phases = doc.phases as Array<Record<string, unknown>>;
      phases[2].fraction = 0;
      phases[0].fraction = 0.55;
      phases[1].fraction = 0.4;
      phases[3].fraction = 0.05;
    });
    const { plan: noPeak } = generate({ template });

    expect(noPeak.weeks.some((entry) => entry.phase === 'peak')).toBe(false);
    expect(noPeak.weeks.filter((entry) => entry.phase === 'taper')).toHaveLength(2);
    expect(planSchema.safeParse(noPeak).success).toBe(true);
  });

  it('gives every positive-fraction phase at least one week', () => {
    const runs = phaseRuns(generate().plan.weeks.map((entry) => entry.phase));
    for (const phase of ['base', 'build', 'peak', 'taper']) {
      expect(
        runs.find(([name]) => name === phase)?.[1] ?? 0,
        `${phase} must get at least one week`,
      ).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('AC-F04-4 — recovery weeks are every fourth week, never a taper week', () => {
  const { plan } = generate();

  it('marks weeks 4, 8, 12, 16, 20 and 24 as recovery', () => {
    expect(plan.weeks.filter((entry) => entry.isRecovery).map((entry) => entry.weekNo)).toEqual([
      4, 8, 12, 16, 20, 24,
    ]);
    expect(recoveryViolations(plan, 4, 0.7)).toEqual([]);
  });

  it('scales each recovery week to the previous non-recovery week x 0.7 within 0.1 km', () => {
    for (const entry of plan.weeks.filter((item) => item.isRecovery)) {
      const previous = week(plan, entry.weekNo - 1);
      expect(previous.isRecovery).toBe(false);
      expect(
        Math.abs(entry.plannedKm - previous.plannedKm * WEEKLY.recoveryWeekFactor),
        `week ${entry.weekNo}: ${entry.plannedKm} vs ${previous.plannedKm} x 0.7`,
      ).toBeLessThanOrEqual(0.11);
    }
  });

  it('never marks a taper week as recovery', () => {
    for (const entry of plan.weeks.filter((item) => item.phase === 'taper')) {
      expect(entry.isRecovery, `taper week ${entry.weekNo}`).toBe(false);
    }
  });

  it('keeps every recovery-week run distance at or above 0.1 km', () => {
    for (const entry of plan.weeks.filter((item) => item.isRecovery)) {
      for (const session of runSessions(entry)) {
        expect(
          session.plannedDistanceM,
          `week ${entry.weekNo} ${session.id}`,
        ).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it('with recoveryWeekEvery = 1 every non-taper week is a recovery week', () => {
    const template = templateWithConstraint('recoveryWeekEvery', 1);
    const { plan: everyWeek } = generate({ template });

    for (const entry of everyWeek.weeks) {
      expect(entry.isRecovery, `week ${entry.weekNo} (${entry.phase})`).toBe(
        entry.phase !== 'taper',
      );
    }
    expect(recoveryViolations(everyWeek, 1, 0.7)).toEqual([]);
    expect(planSchema.safeParse(everyWeek).success).toBe(true);
  });

  it('respects a different recoveryWeekEvery (2) and factor (0.5)', () => {
    const template = templateWithConstraint('recoveryWeekEvery', 2, (doc) => {
      (doc.constraints as Record<string, unknown>).recoveryWeekFactor = 0.5;
    });
    const { plan: everyTwo } = generate({ template });

    expect(everyTwo.weeks.filter((entry) => entry.isRecovery).map((entry) => entry.weekNo)).toEqual(
      [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26],
    );
    expect(recoveryViolations(everyTwo, 2, 0.5)).toEqual([]);
  });
});

describe('AC-F04-4 / AC-F04-5 — the checkers bite on a mutated plan (bite control)', () => {
  const { plan } = generate();

  it('a recovery week that is not scaled is reported', () => {
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 8) as (typeof mutated.weeks)[0];
    target.plannedKm = target.plannedKm * 2;

    expect(recoveryViolations(mutated, 4, 0.7).length).toBeGreaterThan(0);
  });

  it('a missing recovery flag is reported', () => {
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 4) as (typeof mutated.weeks)[0];
    target.isRecovery = false;

    expect(recoveryViolations(mutated, 4, 0.7).length).toBeGreaterThan(0);
  });

  it('a taper week outside the last taperWeeks is reported', () => {
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 5) as (typeof mutated.weeks)[0];
    target.phase = 'taper';

    expect(taperViolations(mutated, 3).length).toBeGreaterThan(0);
  });

  it('a missing taper week is reported', () => {
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 30) as (typeof mutated.weeks)[0];
    target.phase = 'peak';

    expect(taperViolations(mutated, 3).length).toBeGreaterThan(0);
  });
});
