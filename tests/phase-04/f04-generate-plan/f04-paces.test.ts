/**
 * Phase 04 F04 QA acceptance — pace resolution, the source-token labels and the
 * VDOT blend (AC-F04-6, REQ-F04-6, REQ-F04-7, DR-50 §A6).
 *
 * Written from the feature card before reading the implementation: every target's
 * `label` is the template's own token string (optionally with `±N s`), every
 * `paceSecPerKm` is an integer in `[1, 3600]`, the six VDOT bases resolve through
 * `trainingPaces(v(w))`, `goal` resolves from the goal time, `current_race` from
 * `equivalentTime` at the template target distance, and the week's effective VDOT
 * is the linear goal blend capped by `FITNESS_CONFIG.realisticMaxRate`.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG, trainingPaces, vdotFromResult } from '../../../packages/fitness/src/index';
import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';

import {
  OWNER_GOAL,
  OWNER_PROFILE,
  OWNER_STALE,
  OWNER_VDOT,
  allRunTargets,
  blendVdot,
  expectedPaceSecPerKm,
  generate,
  mutatedTemplate,
  paceContractViolations,
  parsedTemplate,
  roundHalfUp,
  runSessions,
  week,
} from './helpers';

const GOAL_PACE = roundHalfUp(OWNER_GOAL.time_s / (OWNER_GOAL.distance_m / 1000));

describe('AC-F04-6 — every target resolves to an integer pace in [1, 3600] with a parseable label', () => {
  const { plan } = generate();

  it('has no pace-contract violation anywhere in the owner plan', () => {
    const violations = paceContractViolations(plan);
    expect(violations, violations.join('; ')).toEqual([]);
  });

  it('carries at least one target on every run session and never more than 10', () => {
    for (const entry of plan.weeks) {
      for (const session of runSessions(entry)) {
        expect(session.targets.length, `week ${entry.weekNo} ${session.id}`).toBeGreaterThanOrEqual(
          1,
        );
        expect(session.targets.length).toBeLessThanOrEqual(10);
      }
    }
  });

  it('uses the template spelling including the ±N s offset as the label', () => {
    const labels = new Set(allRunTargets(plan).map((entry) => entry.target.label));
    for (const expected of [
      'easy_slow',
      'easy_fast',
      'threshold',
      'threshold+5s',
      'marathon-10s',
      'goal',
      'goal+3s',
      'current_race',
    ]) {
      expect(labels, `label "${expected}" must appear verbatim`).toContain(expected);
    }
    for (const label of labels) {
      expect(parsePaceToken(label), `"${label}" must parse`).not.toBeNull();
      expect(label.length).toBeLessThanOrEqual(50);
      expect(PLANNER_LIMITS.paceTokens).toContain(parsePaceToken(label)?.base);
    }
  });

  it('lists one target per distinct token string, in declaration order, without duplicates', () => {
    for (const entry of plan.weeks) {
      for (const session of runSessions(entry)) {
        const labels = session.targets.map((target) => target.label);
        expect(new Set(labels).size, `week ${entry.weekNo} ${session.id}`).toBe(labels.length);
      }
    }
    // Week 2 carries the two-segment long session (progress-4 + marathon-10s).
    const week2Long = runSessions(week(plan, 2)).find((session) => session.slot === 'long');
    expect(week2Long?.targets.map((target) => target.label).length).toBeGreaterThanOrEqual(1);
  });
});

describe('AC-F04-6 — the resolved pace follows trainingPaces(v(w)) / the goal / the template target', () => {
  const { plan } = generate();
  const totalWeeks = plan.weeks.length;
  const targetDistanceM = 42_195;

  it('matches the contracted resolution in every week of the owner plan', () => {
    const mismatches: string[] = [];
    for (const entry of allRunTargets(plan)) {
      const effectiveVdot = blendVdot(OWNER_VDOT, OWNER_GOAL, entry.weekNo, totalWeeks);
      const expected = expectedPaceSecPerKm(
        entry.target.label,
        effectiveVdot,
        OWNER_GOAL,
        targetDistanceM,
      );
      if (entry.target.paceSecPerKm !== expected) {
        mismatches.push(
          `week ${entry.weekNo} "${entry.target.label}": ${String(entry.target.paceSecPerKm)} != ${expected} (v=${effectiveVdot.toFixed(2)})`,
        );
      }
    }
    expect(mismatches.slice(0, 10), `${mismatches.length} mismatch(es)`).toEqual([]);
  });

  it('uses trainingPaces(29.72) in week 1 (current fitness, no blend yet)', () => {
    const paces = trainingPaces(OWNER_VDOT);
    const week1 = runSessions(week(plan, 1)).flatMap((session) => session.targets);
    const easySlow = week1.find((target) => target.label === 'easy_slow');
    expect(easySlow?.paceSecPerKm).toBe(paces.easySlow);
    const currentRace = week1.find((target) => target.label === 'current_race');
    expect(currentRace?.paceSecPerKm).toBe(paces.marathon);
  });

  it('resolves the goal token to roundHalfUp(goal.time_s / goal km) = 341 s/km', () => {
    expect(GOAL_PACE).toBe(341);
    const goalTargets = allRunTargets(plan).filter((entry) => entry.target.label === 'goal');
    expect(goalTargets.length).toBeGreaterThan(0);
    for (const entry of goalTargets) {
      expect(entry.target.paceSecPerKm, `week ${entry.weekNo}`).toBe(GOAL_PACE);
    }
  });

  it('resolves the ±N s offsets exactly (threshold+5s, marathon-10s, goal+3s)', () => {
    const tempoWeek = plan.weeks.find((entry) =>
      runSessions(entry).some((session) => session.templateSessionId === 'q-base-tempo'),
    );
    expect(tempoWeek).toBeDefined();
    const threshold = runSessions(tempoWeek as (typeof plan.weeks)[0])
      .flatMap((session) => session.targets)
      .find((target) => target.label === 'threshold+5s');
    expect(threshold).toBeDefined();
    const vdotAtTempoWeek = blendVdot(
      OWNER_VDOT,
      OWNER_GOAL,
      (tempoWeek as (typeof plan.weeks)[0]).weekNo,
      totalWeeks,
    );
    expect(threshold?.paceSecPerKm).toBe(trainingPaces(vdotAtTempoWeek).threshold + 5);

    const lastWeek = week(plan, totalWeeks);
    const taperLabels = runSessions(lastWeek).flatMap((session) => session.targets);
    expect(taperLabels.find((target) => target.label === 'goal+3s')?.paceSecPerKm).toBe(
      GOAL_PACE + 3,
    );

    const buildWeek = plan.weeks.find((entry) => entry.phase === 'build');
    expect(buildWeek).toBeDefined();
    const marathonOffset = (buildWeek === undefined ? [] : runSessions(buildWeek))
      .flatMap((session) => session.targets)
      .find((target) => target.label === 'marathon-10s');
    expect(marathonOffset).toBeDefined();
    const vdotAtBuildWeek = blendVdot(OWNER_VDOT, OWNER_GOAL, buildWeek?.weekNo ?? 1, totalWeeks);
    expect(marathonOffset?.paceSecPerKm).toBe(trainingPaces(vdotAtBuildWeek).marathon - 10);
  });
});

describe('REQ-F04-7 — the VDOT blend is linear, monotone and capped by the fitness model', () => {
  const { plan } = generate();
  const totalWeeks = plan.weeks.length;
  const goalVdot = vdotFromResult(OWNER_GOAL.distance_m, OWNER_GOAL.time_s);
  const capAtLastWeek = OWNER_VDOT + FITNESS_CONFIG.realisticMaxRate * (totalWeeks - 1);

  it('the goal VDOT (37.90 per Appendix C) is above the realistic cap, so the cap is active', () => {
    expect(goalVdot).toBeCloseTo(37.9, 1);
    expect(goalVdot).toBeGreaterThan(capAtLastWeek);
    expect(blendVdot(OWNER_VDOT, OWNER_GOAL, totalWeeks, totalWeeks)).toBeCloseTo(
      capAtLastWeek,
      10,
    );
  });

  it('resolves the last week from the capped VDOT, not from the goal VDOT', () => {
    const lastWeek = plan.weeks[totalWeeks - 1];
    const easySlow = runSessions(lastWeek)
      .flatMap((session) => session.targets)
      .find((target) => target.label === 'easy_slow');
    expect(easySlow?.paceSecPerKm).toBe(
      expectedPaceSecPerKm('easy_slow', capAtLastWeek, OWNER_GOAL, 42_195),
    );
    expect(easySlow?.paceSecPerKm).not.toBe(
      expectedPaceSecPerKm('easy_slow', goalVdot, OWNER_GOAL, 42_195),
    );
  });

  it('the implied fitness is non-decreasing week over week (same token, easier or equal pace)', () => {
    // `easy_fast` appears in the taper long run only, so use `easy_slow`: it is on
    // the long session of every base/build/peak week.
    const paces = plan.weeks
      .filter((entry) => entry.weekNo % 4 !== 0)
      .map((entry) => {
        const target = runSessions(entry)
          .flatMap((session) => session.targets)
          .find((item) => item.label === 'easy_slow');
        return { weekNo: entry.weekNo, pace: target?.paceSecPerKm ?? null };
      })
      .filter((entry) => entry.pace !== null);

    expect(paces.length).toBeGreaterThan(10);
    for (let index = 1; index < paces.length; index += 1) {
      expect(
        paces[index].pace as number,
        `week ${paces[index].weekNo} is slower than week ${paces[index - 1].weekNo}`,
      ).toBeLessThanOrEqual(paces[index - 1].pace as number);
    }
    // Faster at the end than at the start (the blend actually moved).
    expect(paces.at(-1)?.pace as number).toBeLessThan(paces[0].pace as number);
  });

  it('invents no decline when the goal VDOT is not above the current VDOT', () => {
    const slowerGoal = { ...OWNER_GOAL, time_s: 20_000 };
    const { plan: flat } = generate({ goal: slowerGoal });

    for (const entry of flat.weeks) {
      for (const target of runSessions(entry).flatMap((session) => session.targets)) {
        const token = parsePaceToken(target.label);
        if (token === null || token.base === 'goal' || token.base === 'current_race') continue;
        const expected = expectedPaceSecPerKm(target.label, OWNER_VDOT, slowerGoal, 42_195);
        expect(target.paceSecPerKm, `week ${entry.weekNo} ${target.label}`).toBe(expected);
      }
    }
  });
});

describe('REQ-F04-6 — all eight pace tokens resolve; an out-of-range pace fails closed', () => {
  const tokensTemplate = () => parsedTemplate(tokensFixture());

  it('resolves each of the eight tokens (PLANNER_LIMITS.paceTokens) from the same week', () => {
    const { plan } = generate({ template: tokensTemplate(), vdotInfo: OWNER_STALE });
    const baseWeek = plan.weeks.find((entry) =>
      runSessions(entry).some((session) => session.templateSessionId === 'q-tokens'),
    );
    expect(baseWeek).toBeDefined();
    const session = runSessions(baseWeek as (typeof plan.weeks)[0]).find(
      (item) => item.templateSessionId === 'q-tokens',
    );
    expect(session?.targets.map((target) => target.label)).toEqual([
      'easy_slow',
      'easy_fast',
      'marathon',
      'threshold',
      'interval',
      'rep',
      'goal',
      'current_race',
    ]);

    const effectiveVdot = blendVdot(
      OWNER_VDOT,
      OWNER_GOAL,
      (baseWeek as (typeof plan.weeks)[0]).weekNo,
      plan.weeks.length,
    );
    for (const target of session?.targets ?? []) {
      expect(target.paceSecPerKm, target.label).toBe(
        expectedPaceSecPerKm(target.label, effectiveVdot, OWNER_GOAL, 42_195),
      );
      expect(Number.isInteger(target.paceSecPerKm)).toBe(true);
      expect(target.paceSecPerKm).toBeGreaterThanOrEqual(1);
      expect(target.paceSecPerKm).toBeLessThanOrEqual(3600);
    }
  });

  it('fails closed with a RangeError when an offset pushes the pace below 1 s/km (no clamp)', () => {
    const template = mutatedTemplate((doc) => {
      const sessions = doc.sessions as Array<Record<string, unknown>>;
      sessions[0].segments = [{ type: 'tempo', distanceKm: 4, pace: 'threshold-600s' }];
    });

    expect(() =>
      generate({
        template,
        vdotInfo: { currentVdot: 120, confidence: 'measured' },
      }),
    ).toThrow(RangeError);
  });

  it("propagates equivalentTime's RangeError untouched (B-03-03, no clamp)", () => {
    // `equivalentTime(10, 200_000)` is below the model's slowest bracket endpoint,
    // so the fitness model throws; the planner must let it through.
    const template = mutatedTemplate((doc) => {
      (doc.target as Record<string, unknown>).distance_m = 200_000;
      doc.tests = [{ week: 5, kind: 'race', distance_m: 21_097, label: 'Bracket test' }];
    });

    expect(() =>
      generate({
        template,
        profile: OWNER_PROFILE,
        vdotInfo: { currentVdot: 10, confidence: 'measured' },
      }),
    ).toThrow(RangeError);
  });
});

/** The fixture with one base quality session that uses all eight tokens. */
function tokensFixture(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: 'qa-tokens-v1',
    name: 'QA all tokens',
    target: { distance_m: 42_195 },
    runsPerWeek: 2,
    weeks: { min: 8, ideal: 10, max: 12 },
    constraints: {
      maxWeeklyIncreasePct: 100,
      allowLongRunShareAbove: 0.9,
      recoveryWeekEvery: 4,
      recoveryWeekFactor: 0.7,
      maxLongRunKm: 30,
      taperWeeks: 1,
    },
    weekPattern: { quality: 'sat', long: 'sun', strength: [] },
    phases: [
      { name: 'base', fraction: 0.5 },
      { name: 'build', fraction: 0.3 },
      { name: 'peak', fraction: 0.15 },
      { name: 'taper', fraction: 0.05 },
    ],
    progression: {
      long: { startKm: 10, peakKm: 20, stepKm: 1 },
      quality: { startKm: 8, peakKm: 8 },
    },
    sessions: [
      {
        id: 'q-tokens',
        phase: 'base',
        slot: 'quality',
        kind: 'quality',
        segments: [
          { type: 'easy', distanceKm: 1, pace: 'easy_slow' },
          { type: 'easy', distanceKm: 1, pace: 'easy_fast' },
          { type: 'marathon', distanceKm: 1, pace: 'marathon' },
          { type: 'tempo', distanceKm: 1, pace: 'threshold' },
          { type: 'interval', distanceKm: 1, pace: 'interval' },
          { type: 'rep', distanceKm: 1, pace: 'rep' },
          { type: 'race', distanceKm: 1, pace: 'goal' },
          { type: 'race', distanceKm: 1, pace: 'current_race' },
        ],
      },
      {
        id: 'l-base',
        phase: 'base',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
      },
      {
        id: 'q-build',
        phase: 'build',
        slot: 'quality',
        kind: 'quality',
        segments: [{ type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' }],
      },
      {
        id: 'l-build',
        phase: 'build',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
      },
      {
        id: 'q-peak',
        phase: 'peak',
        slot: 'quality',
        kind: 'quality',
        segments: [{ type: 'race', distanceKm: 'progress', pace: 'goal' }],
      },
      {
        id: 'l-peak',
        phase: 'peak',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_fast' }],
      },
      {
        id: 'q-taper',
        phase: 'taper',
        slot: 'quality',
        kind: 'quality',
        segments: [{ type: 'race', distanceKm: 'progress', pace: 'goal+3s' }],
      },
      {
        id: 'l-taper',
        phase: 'taper',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
      },
    ],
    tests: [],
  };
}
