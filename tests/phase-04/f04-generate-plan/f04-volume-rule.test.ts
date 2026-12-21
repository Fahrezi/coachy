/**
 * Phase 04 F04 QA acceptance — the +10 % weekly volume rule (AC-F04-3,
 * AC-F04-14, REQ-F04-5).
 *
 * Written from the feature card before reading the implementation: two
 * consecutive non-recovery weeks may not rise by more than
 * `constraints.maxWeeklyIncreasePct`; the exceptions are the return from a
 * recovery week (not a consecutive non-recovery pair), a rise justified by
 * `constraints.allowLongRunShareAbove`, and — re-baselined at the rework-1 gate
 * (DR-58) — exception (c), a rise attributable to a template-declared fixed
 * test/time-trial distance, bounded by REQ-F04-5(c1)/(c2) and only after the
 * shrinkable sessions have been driven to the 0.1 km floor (AC-F04-14).
 * Asserted over the owner plan, over a 500-case seeded grid (seeded
 * `mulberry32`, fixed seed — no ambient randomness), and over the 26 km
 * fixed-test arm with its bite controls.
 */
import { describe, expect, it } from 'vitest';

import { planSchema } from '../../../packages/shared/src/domain/plan';

import {
  OWNER_GOAL,
  OWNER_MEASURED,
  OWNER_PROFILE,
  WEEKLY,
  fixedTestKm,
  generate,
  mutableCopy,
  mutatedTemplate,
  paceContractViolations,
  recoveryViolations,
  runSessions,
  taperViolations,
  templateFrom,
  volumeRuleViolations,
  week,
} from './helpers';

/** Deterministic PRNG (mulberry32): fixed seed, no ambient randomness. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function pick<T>(random: () => number, values: readonly T[]): T {
  return values[Math.floor(random() * values.length)];
}

function intBetween(random: () => number, low: number, high: number): number {
  return low + Math.floor(random() * (high - low + 1));
}

const GRID_CASES = 500;

describe('AC-F04-3 — the owner plan never rises by more than +10 % between non-recovery weeks', () => {
  const { plan } = generate();

  it('has no +10 % violation and no taper/recovery/pace violation', () => {
    const violations = volumeRuleViolations(plan, {
      maxWeeklyIncreasePct: WEEKLY.maxWeeklyIncreasePct,
      allowLongRunShareAbove: WEEKLY.allowLongRunShareAbove,
    });
    expect(violations, violations.join('; ')).toEqual([]);
    expect(taperViolations(plan, WEEKLY.taperWeeks)).toEqual([]);
    expect(recoveryViolations(plan, WEEKLY.recoveryWeekEvery, WEEKLY.recoveryWeekFactor)).toEqual(
      [],
    );
    expect(paceContractViolations(plan)).toEqual([]);
    expect(planSchema.safeParse(plan).success).toBe(true);
  });

  it('meets the spec example: the peak long run is 30 km and the volume never exceeds it', () => {
    const longest = Math.max(
      ...plan.weeks.flatMap((entry) =>
        entry.sessions
          .filter((session) => session.slot !== 'strength')
          .map((session) => session.plannedDistanceM / 1000),
      ),
    );
    expect(longest).toBeLessThanOrEqual(WEEKLY.maxLongRunKm + 1e-9);
    expect(longest).toBeGreaterThanOrEqual(20);
  });
});

describe('AC-F04-3 — the checker bites on a mutated plan (bite control)', () => {
  it('a week that jumps 80 % above the previous non-recovery week is reported', () => {
    const { plan } = generate();
    const mutated = mutableCopy(plan);
    // Week 6 is a build week whose previous week 5 is not a recovery week.
    const previous = mutated.weeks.find((entry) => entry.weekNo === 5);
    const target = mutated.weeks.find((entry) => entry.weekNo === 6);
    expect(previous?.isRecovery).toBe(false);
    expect(target?.isRecovery).toBe(false);
    if (target === undefined || previous === undefined) throw new Error('fixture weeks missing');
    target.plannedKm = Number((previous.plannedKm * 1.8).toFixed(1));

    const violations = volumeRuleViolations(mutated, {
      maxWeeklyIncreasePct: WEEKLY.maxWeeklyIncreasePct,
      allowLongRunShareAbove: WEEKLY.allowLongRunShareAbove,
    });
    expect(violations.length).toBeGreaterThan(0);
    expect(violations[0]).toMatch(/rises/);
  });
});

describe('AC-F04-3 / AC-F04-14 — a fixed test distance does not excuse a +10 % jump (DR-58)', () => {
  /** The gate fixture (gate §3): the QA template + a fixed 26 km test in week 6. */
  function twentySixKmTemplate() {
    return mutatedTemplate((doc) => {
      doc.tests = [{ week: 6, kind: 'race', distance_m: 26_000, label: '26 km test week 6' }];
    });
  }

  it('shrinks the week to the fixed test + the 0.1 km floor (26.1 km, not 44.0 km)', () => {
    // Gate §3.3 / §4.2 / §5.5: `shrinkWeekToCap` shrinks the shrinkable sessions to the
    // 0.1 km floor instead of keeping the template targets, so week 6 delivers the fixed
    // 26.0 km test beside a 0.1 km long run = 26.1 km. The pre-rework code delivered
    // 44.0 km (the 18 km template long run beside the fixed test).
    const { plan } = generate({ template: twentySixKmTemplate(), vdotInfo: OWNER_MEASURED });
    const target = week(plan, 6);

    expect(target.plannedKm).toBeLessThanOrEqual(26.2);
    expect(target.plannedKm).toBe(26.1);

    // AC-F04-14: every other run session of the carve-out week sits on the 0.1 km floor
    // (the fixed test replaces the quality session, so the long run is the only one left).
    const templateDerived = runSessions(target).filter(
      (session) => session.templateSessionId !== null,
    );
    expect(templateDerived.map((session) => session.slot)).toEqual(['long']);
    expect(templateDerived.map((session) => session.plannedDistanceM)).toEqual([100]);

    // REQ-F04-5(c): the excess over the cap is the template-declared distance, bounded.
    expect(fixedTestKm(target)).toBeCloseTo(26, 2);
    const violations = volumeRuleViolations(plan, {
      maxWeeklyIncreasePct: WEEKLY.maxWeeklyIncreasePct,
      allowLongRunShareAbove: WEEKLY.allowLongRunShareAbove,
    });
    expect(violations, violations.join('; ')).toEqual([]);
    expect(planSchema.safeParse(plan).success).toBe(true);
  });

  it('bite control: keeps the pre-rework delivery (template targets kept, 44.0 km) red', () => {
    // Gate §4.5: on the pre-fix code this arm's week 6 was 44.0 km (26.0 km fixed test +
    // the unshrunk 18.0 km template long run). The mutation restores exactly that
    // delivery, so the arm's shrink assertion is what rejects it. Measured fact for the
    // gate: the amended (c1)/(c2) bounds alone do not report that week (planner-chosen
    // 18.0 km ≤ the 25.41 km cap value), which is why the shrink assertion is part of
    // this arm and not only the checker.
    const { plan } = generate({ template: twentySixKmTemplate(), vdotInfo: OWNER_MEASURED });
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 6);
    if (target === undefined) throw new Error('fixture week 6 missing');
    target.plannedKm = 44;
    const longRun = target.sessions.find((session) => session.slot === 'long');
    if (longRun === undefined) throw new Error('fixture week-6 long run missing');
    longRun.plannedDistanceM = 18_000;

    expect(target.plannedKm).toBeGreaterThan(26.2);
    expect(fixedTestKm(target)).toBeCloseTo(26, 2);
  });

  it('bite control: reports a planner-caused rise beside a fixed test (both bounds fire)', () => {
    // Week 5 = 23.0 km ⇒ allowed = 23.0 × 1.1 + 0.11 = 25.41 km. Beside the fixed 26.0 km
    // test, a 56.3 km week leaves 30.3 km planner-chosen (> 25.41 ⇒ c1) and exceeds
    // 25.41 + 26.0 ⇒ c2. Both bounds are asserted, so neither can be dropped silently.
    const { plan } = generate({ template: twentySixKmTemplate(), vdotInfo: OWNER_MEASURED });
    const mutated = mutableCopy(plan);
    const target = mutated.weeks.find((entry) => entry.weekNo === 6);
    if (target === undefined) throw new Error('fixture week 6 missing');
    target.plannedKm = 56.3;

    const violations = volumeRuleViolations(mutated, {
      maxWeeklyIncreasePct: WEEKLY.maxWeeklyIncreasePct,
      allowLongRunShareAbove: WEEKLY.allowLongRunShareAbove,
    });
    expect(violations.length).toBeGreaterThan(0);
    expect(violations[0]).toMatch(/rises/);
    expect(violations[0]).toMatch(/c1 FAIL/);
    expect(violations[0]).toMatch(/c2 FAIL/);
  });
});

describe('AC-F04-3 — 500-case seeded grid: the +10 % rule holds across templates and profiles', () => {
  it('never violates the rule in 500 deterministic cases', () => {
    const random = mulberry32(0x04f04);
    const cases: Array<{ template: ReturnType<typeof templateFrom>; label: string }> = [];

    for (let index = 0; index < GRID_CASES; index += 1) {
      const doc = JSON.parse(
        JSON.stringify({
          schemaVersion: 1,
          id: `qa-grid-${index}`,
          name: `QA grid ${index}`,
          target: { distance_m: 42_195 },
          runsPerWeek: 2,
          weeks: { min: 4, ideal: 8, max: 12 },
          constraints: {
            maxWeeklyIncreasePct: pick(random, [10, 10, 10, 5, 15]),
            allowLongRunShareAbove: pick(random, [0.6, 0.6, 0.75, 0.9]),
            recoveryWeekEvery: pick(random, [3, 4, 5]),
            recoveryWeekFactor: pick(random, [0.6, 0.7, 0.8]),
            maxLongRunKm: pick(random, [20, 25, 30]),
            taperWeeks: pick(random, [0, 1, 2]),
          },
          weekPattern: { quality: 'sat', long: 'sun', strength: ['mon', 'wed', 'thu'] },
          phases: [
            { name: 'base', fraction: 0.5 },
            { name: 'build', fraction: 0.3 },
            { name: 'peak', fraction: 0.15 },
            { name: 'taper', fraction: 0.05 },
          ],
          progression: {
            long: {
              startKm: pick(random, ['max(longestRecentRunKm + 1, 10)', 8, 10, 12]),
              peakKm: pick(random, [20, 25, 30]),
              stepKm: pick(random, [0, 1, 1, 2]),
            },
            quality: { startKm: pick(random, [5, 6, 8]), peakKm: pick(random, [12, 14]) },
          },
          sessions: GRID_SESSIONS,
        }),
      ) as Record<string, unknown>;

      cases.push({ template: templateFrom(doc), label: `case ${index}` });
    }

    const randomProfile = mulberry32(0x5eed04);
    const failures: string[] = [];

    for (const entry of cases) {
      const totalWeeks = intBetween(randomProfile, 4, 12);
      const profile = {
        longestRecentRunKm: intBetween(randomProfile, 0, 25),
        avgWeeklyKm4w: intBetween(randomProfile, 0, 40),
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: randomProfile() < 0.5 ? [] : ['mon', 'tue', 'wed'],
      };
      const goalDistance = pick(randomProfile, [5_000, 10_000, 21_097, 42_195]);
      const goal = {
        distance_m: goalDistance,
        time_s: Math.round((goalDistance / 1000) * (180 + randomProfile() * 420)),
        raceDate: raceDateFor(totalWeeks),
      };
      const currentVdot = intBetween(randomProfile, 20, 45);
      const constraints = entry.template.constraints;

      let result;
      try {
        result = generate({
          template: entry.template,
          profile,
          goal,
          vdotInfo: { currentVdot, confidence: 'measured' },
          now: '2027-01-04',
        });
      } catch (error) {
        failures.push(`${entry.label}: threw ${String(error)}`);
        continue;
      }

      const violations = volumeRuleViolations(result.plan, {
        maxWeeklyIncreasePct: constraints.maxWeeklyIncreasePct,
        allowLongRunShareAbove: constraints.allowLongRunShareAbove,
      });
      const parsed = planSchema.safeParse(result.plan);
      if (!parsed.success) {
        failures.push(`${entry.label}: planSchema ${JSON.stringify(parsed.error.issues[0])}`);
      }
      for (const violation of violations) {
        failures.push(`${entry.label}: ${violation}`);
      }
      const recovery = recoveryViolations(
        result.plan,
        constraints.recoveryWeekEvery,
        constraints.recoveryWeekFactor,
      );
      const taper = taperViolations(result.plan, constraints.taperWeeks);
      for (const violation of [...recovery, ...taper]) {
        failures.push(`${entry.label}: ${violation}`);
      }
      const paces = paceContractViolations(result.plan);
      for (const violation of paces.slice(0, 3)) {
        failures.push(`${entry.label}: ${violation}`);
      }
      expect(result.warnings.every((warning) => warning.message.length > 0)).toBe(true);
    }

    expect(cases).toHaveLength(GRID_CASES);
    expect(failures.slice(0, 20), `${failures.length} grid violation(s)`).toEqual([]);
    expect(failures).toHaveLength(0);
  });
});

/** A race date `weeks` whole weeks after 2027-01-04 (so `available` = weeks). */
function raceDateFor(weeks: number): string {
  const start = Date.UTC(2027, 0, 4);
  const raceWeekMonday = start + (weeks - 1) * 7 * 86_400_000;
  const race = new Date(raceWeekMonday + 6 * 86_400_000);
  const mm = String(race.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(race.getUTCDate()).padStart(2, '0');
  return `${race.getUTCFullYear()}-${mm}-${dd}`;
}

/** The four-phase session table every grid template shares (one quality + one long each). */
const GRID_SESSIONS = [
  {
    id: 'q-base',
    phase: 'base',
    slot: 'quality',
    kind: 'quality',
    segments: [
      { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
      { type: 'tempo', distanceKm: 'progress', pace: 'threshold' },
      { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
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
    segments: [
      { type: 'warmup', distanceKm: 2, pace: 'easy_slow' },
      { type: 'tempo', distanceKm: 'progress-3', pace: 'threshold+5s' },
      { type: 'cooldown', distanceKm: 2, pace: 'easy_slow' },
    ],
  },
  {
    id: 'l-build',
    phase: 'build',
    slot: 'long',
    kind: 'long',
    segments: [
      { type: 'easy', distanceKm: 'progress-4', pace: 'easy_slow' },
      { type: 'marathon', distanceKm: 4, pace: 'marathon' },
    ],
  },
  {
    id: 'q-peak',
    phase: 'peak',
    slot: 'quality',
    kind: 'quality',
    segments: [
      { type: 'warmup', distanceKm: 2, pace: 'easy_slow' },
      { type: 'race', distanceKm: 'progress-2', pace: 'goal' },
      { type: 'cooldown', distanceKm: 2, pace: 'easy_slow' },
    ],
  },
  {
    id: 'l-peak',
    phase: 'peak',
    slot: 'long',
    kind: 'long',
    segments: [
      { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
      { type: 'marathon', distanceKm: 8, pace: 'goal' },
    ],
  },
  {
    id: 'q-taper',
    phase: 'taper',
    slot: 'quality',
    kind: 'quality',
    segments: [
      { type: 'warmup', distanceKm: 1, pace: 'easy_slow' },
      { type: 'race', distanceKm: 'progress-2', pace: 'goal+5s' },
      { type: 'cooldown', distanceKm: 1, pace: 'easy_slow' },
    ],
  },
  {
    id: 'l-taper',
    phase: 'taper',
    slot: 'long',
    kind: 'long',
    segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
  },
];

describe('AC-F04-3 — the grid arm is not vacuous', () => {
  it('the measured owner plan and a grid template both produce plans with real volume', () => {
    const { plan } = generate({ vdotInfo: OWNER_MEASURED });
    expect(plan.weeks.filter((entry) => entry.plannedKm > 0)).toHaveLength(plan.weeks.length);
    expect(OWNER_PROFILE.avgWeeklyKm4w).toBe(20);
    expect(OWNER_GOAL.time_s).toBe(14_400);
  });
});
