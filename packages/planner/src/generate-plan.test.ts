import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG, trainingPaces } from '@coach/fitness';
import {
  isValidLocalDate,
  mondayOfWeek,
  planSchema,
  templateSchema,
  weeksBetween,
} from '@coach/shared';
import type { PlanWeek, PlannedSession, Template } from '@coach/shared';

import { PLANNER_LIMITS } from './config';
import { generatePlan as generatePlanFromModule } from './generate-plan';
import type {
  FitnessProfileLike,
  GeneratePlanResult,
  GoalLike,
  PlanWarningCode,
  VdotInfo,
} from './generate-plan';
import { parsePaceToken } from './pace-token';

/** The Appendix A owner profile (build plan §4.1, Appendix A). */
const OWNER_PROFILE: FitnessProfileLike = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
};

const OWNER_GOAL: GoalLike = { distance_m: 42195, time_s: 14400, raceDate: '2027-06-20' };

const OWNER_VDOT: VdotInfo = { currentVdot: 29.72, confidence: 'stale' };

/** The same fitness, measured: no week-1 5K time trial (REQ-F04-9). */
const OWNER_MEASURED: VdotInfo = { currentVdot: 29.72, confidence: 'measured' };

/** `now` for the owner scenario: a Monday, 30 whole weeks before the race week. */
const OWNER_NOW = '2026-11-23';

/** The §4.1 template: the six constraints, the four phase fractions and the Appendix B sessions. */
const TEMPLATE_INPUT = {
  schemaVersion: 1,
  id: 'marathon-2day-v1',
  name: 'Marathon, 2 runs per week',
  author: 'owner',
  target: { distance_m: 42195 },
  runsPerWeek: 2,
  weeks: { min: 20, ideal: 30, max: 40 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 0.6,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 30,
    taperWeeks: 3,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: ['mon', 'wed', 'thu'] },
  phases: [
    { name: 'base', fraction: 0.5 },
    { name: 'build', fraction: 0.35 },
    { name: 'peak', fraction: 0.1 },
    { name: 'taper', fraction: 0.05 },
  ],
  progression: {
    long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
    quality: { startKm: 6, peakKm: 14 },
  },
  sessions: [
    {
      id: 'q-base-strides',
      phase: 'base',
      slot: 'quality',
      kind: 'easy',
      segments: [
        { type: 'easy', distanceKm: 'fill', pace: 'easy_fast' },
        { type: 'strides', count: 4, seconds: 20 },
      ],
    },
    {
      id: 'q-base-tempo',
      phase: 'base',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    },
    {
      id: 'q-build-cruise',
      phase: 'build',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'cruise', distanceKm: 'progress', pace: 'threshold' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    },
    {
      id: 'q-peak-racepace',
      phase: 'peak',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 'progress', pace: 'goal' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    },
    {
      id: 'q-taper-sharp',
      phase: 'taper',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1, pace: 'easy_slow' },
        { type: 'sharp', distanceKm: 4, pace: 'interval-10s' },
      ],
    },
    {
      id: 'l-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
    {
      id: 'l-build',
      phase: 'build',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
    {
      id: 'l-mp-finish',
      phase: 'peak',
      slot: 'long',
      kind: 'long',
      segments: [
        { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 8, pace: 'goal' },
      ],
    },
    {
      id: 'l-taper',
      phase: 'taper',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress-12', pace: 'easy_slow' }],
    },
  ],
  tests: [{ week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' }],
};

/** A fresh validated copy of the §4.1 template. */
function ownerTemplate(): Template {
  return templateSchema.parse(TEMPLATE_INPUT);
}

/** A template whose `constraints` carry the given override. */
function templateWithConstraints(patch: Record<string, unknown>): Template {
  return templateSchema.parse({
    ...TEMPLATE_INPUT,
    constraints: { ...TEMPLATE_INPUT.constraints, ...patch },
  });
}

/** A template with the given `tests` entries and an optional extra override. */
function templateWithTests(
  tests: readonly Record<string, unknown>[],
  patch: Record<string, unknown> = {},
): Template {
  return templateSchema.parse({ ...TEMPLATE_INPUT, ...patch, tests: [...tests] });
}

function generate(
  template: Template = ownerTemplate(),
  profile: FitnessProfileLike = OWNER_PROFILE,
  goal: GoalLike = OWNER_GOAL,
  vdotInfo: VdotInfo = OWNER_VDOT,
  now: string = OWNER_NOW,
): GeneratePlanResult {
  return generatePlanFromModule(template, profile, goal, vdotInfo, now);
}

function weeksOf(result: GeneratePlanResult): readonly PlanWeek[] {
  return result.plan.weeks;
}

function sessionsOn(week: PlanWeek, day: string): readonly PlannedSession[] {
  return week.sessions.filter((session) => session.day === day);
}

function sessionsIn(week: PlanWeek, slot: PlannedSession['slot']): readonly PlannedSession[] {
  return week.sessions.filter((session) => session.slot === slot);
}

function runSessions(week: PlanWeek): readonly PlannedSession[] {
  return week.sessions.filter((session) => session.slot !== 'strength');
}

function longKmOf(week: PlanWeek): number {
  return runSessions(week)
    .filter((session) => session.slot === 'long')
    .reduce((sum, session) => sum + session.plannedDistanceM / 1000, 0);
}

/** Half-up rounding of a kilometer value to one decimal, the plan's own distance resolution. */
function roundKm(value: number): number {
  return Math.floor(value * 10 + 0.5) / 10;
}

function warningCodes(result: GeneratePlanResult): readonly PlanWarningCode[] {
  return result.warnings.map((warning) => warning.code);
}

/** Index of the previous week that is not a recovery week, or -1. */
function previousNonRecovery(weeks: readonly PlanWeek[], index: number): number {
  let previous = index - 1;
  while (previous >= 0 && weeks[previous].isRecovery) {
    previous -= 1;
  }
  return previous;
}

/** A week's template-derived (scalable) run distance in km, rounded to 0.1 (AC-F04-13). */
function scalableKm(week: PlanWeek): number {
  const meters = runSessions(week)
    .filter((session) => session.templateSessionId !== null)
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundKm(meters / 1000);
}

/** A week's fixed test / time-trial distance in km — never scaled, never inherited (REQ-F04-9). */
function fixedTestKm(week: PlanWeek): number {
  const meters = runSessions(week)
    .filter((session) => session.templateSessionId === null)
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundKm(meters / 1000);
}

/** The test / time-trial sessions of a week. */
function testSessions(week: PlanWeek): readonly PlannedSession[] {
  return runSessions(week).filter((session) => session.templateSessionId === null);
}

/** A week's `plannedKm` from its run sessions, half-up to 0.1 km (REQ-F04-5). */
function plannedKmOf(week: PlanWeek): number {
  const meters = runSessions(week).reduce((sum, session) => sum + session.plannedDistanceM, 0);
  return roundKm(meters / 1000);
}

/**
 * Every R-01 / AC-F04-13 violation of one plan: each recovery week's scalable distance against the
 * previous non-recovery week's delivered template-derived volume × `recoveryWeekFactor`, plus the
 * "a recovery week is never bigger than the week it recovers" rule (measured on the template-derived
 * volume, because a fixed test distance inside the recovery week is excluded from both sides —
 * REQ-F04-3 / DR-58).
 */
function recoveryViolations(
  weeks: readonly PlanWeek[],
  factor: number,
  slack = 0.11,
): readonly string[] {
  const violations: string[] = [];

  for (const [index, week] of weeks.entries()) {
    if (!week.isRecovery) {
      continue;
    }
    const previous = previousNonRecovery(weeks, index);
    if (previous < 0) {
      continue;
    }
    const base = scalableKm(weeks[previous]);
    const measured = scalableKm(week);
    const expected = base * factor;
    if (Math.abs(measured - expected) > slack) {
      violations.push(
        `week ${week.weekNo} scalable ${measured.toFixed(1)} vs ${base.toFixed(1)} x ${factor}`,
      );
    }
    if (measured > base + 1e-9) {
      violations.push(`week ${week.weekNo} recovery ${measured} km > recovered ${base} km`);
    }
    if (fixedTestKm(week) === 0 && week.plannedKm > weeks[previous].plannedKm + 1e-9) {
      violations.push(
        `week ${week.weekNo} recovery ${week.plannedKm} > recovered ${weeks[previous].plannedKm}`,
      );
    }
  }

  return violations;
}

/**
 * Every R-02 / AC-F04-14 violation of one plan, using the amended REQ-F04-5 exception (c):
 * (c1) the cap still applies to everything the planner chooses —
 * `plannedKm − fixedTestKm ≤ cap × plannedKm(previous non-recovery week) + 0.11`;
 * (c2) the week exceeds the cap by at most the fixed distance itself —
 * `plannedKm ≤ cap × plannedKm(previous) + fixedTestKm + 0.11`;
 * (c3) the shrink assertion — when the fixed distance alone already exceeds the cap and the other
 * run sessions can reach the 0.1 km floor, they sit on it.
 */
function volumeRuleViolations(
  plan: { readonly weeks: readonly PlanWeek[] },
  maxWeeklyIncreasePct: number,
  allowLongRunShareAbove: number,
): readonly string[] {
  const violations: string[] = [];
  const cap = 1 + maxWeeklyIncreasePct / 100;

  for (let index = 0; index + 1 < plan.weeks.length; index += 1) {
    const previous = plan.weeks[index];
    const next = plan.weeks[index + 1];
    if (previous.isRecovery || next.isRecovery) {
      continue;
    }
    const shareAllowed =
      next.plannedKm > 0 && longKmOf(next) / next.plannedKm > allowLongRunShareAbove;
    if (shareAllowed) {
      continue;
    }

    const allowed = previous.plannedKm * cap;
    const fixed = fixedTestKm(next);
    if (next.plannedKm - fixed > allowed + 0.11) {
      violations.push(
        `week ${next.weekNo} planner volume ${(next.plannedKm - fixed).toFixed(1)} km > ` +
          `${allowed.toFixed(2)} km (c1)`,
      );
    }
    if (next.plannedKm > allowed + fixed + 0.11) {
      violations.push(
        `week ${next.weekNo} total ${next.plannedKm.toFixed(1)} km > ${(allowed + fixed).toFixed(
          2,
        )} km (c2)`,
      );
    }
    if (fixed > allowed && next.plannedKm > allowed) {
      const belowFloor = runSessions(next).filter(
        (session) => session.templateSessionId !== null && session.plannedDistanceM !== 100,
      );
      if (belowFloor.length > 0) {
        violations.push(
          `week ${next.weekNo} keeps ${belowFloor.length} shrinkable session(s) above the 0.1 km ` +
            'floor beside a fixed test distance (c3)',
        );
      }
    }
  }

  return violations;
}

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

describe('generatePlan — weeks (REQ-F04-2)', () => {
  it('generates the 30-week owner plan from a Monday start to the race week', () => {
    const result = generate();
    const weeks = weeksOf(result);

    expect(weeks).toHaveLength(30);
    expect(weeks[0].weekNo).toBe(1);
    expect(weeks[0].startDate).toBe('2026-11-23');
    expect(weeks[29].weekNo).toBe(30);
    expect(weeks[29].startDate).toBe('2027-06-14');
    expect(mondayOfWeek('2027-06-20')).toBe('2027-06-14');
    for (const [index, week] of weeks.entries()) {
      expect(week.startDate).toBe(mondayOfWeek(week.startDate));
      if (index > 0) {
        expect(weeksBetween(weeks[index - 1].startDate, week.startDate)).toBe(1);
      }
    }
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('is byte-identical for identical inputs and never mutates its inputs', () => {
    const template = ownerTemplate();
    const profile = { ...OWNER_PROFILE, runDays: [...OWNER_PROFILE.runDays] };
    const goal = { ...OWNER_GOAL };
    const vdotInfo = { ...OWNER_VDOT };
    const before = JSON.stringify({ template, profile, goal, vdotInfo });

    const first = generate(template, profile, goal, vdotInfo);
    const second = generate(template, profile, goal, vdotInfo);

    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(JSON.stringify(first.plan)).toBe(JSON.stringify(second.plan));
    expect(JSON.stringify({ template, profile, goal, vdotInfo })).toBe(before);
  });

  it('starts on the next Monday when now is not a Monday', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2026-11-25');
    const weeks = weeksOf(result);

    expect(weeks[0].startDate).toBe('2026-11-30');
    expect(weeks[weeks.length - 1].startDate).toBe('2027-06-14');
    expect(warningCodes(result)).not.toContain('compressed_plan');
  });

  it('produces a compressed plan with a warning when the race is closer than weeks.min', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2027-02-08');
    const weeks = weeksOf(result);

    expect(weeks).toHaveLength(19);
    expect(weeks[0].startDate).toBe('2027-02-08');
    expect(weeks[18].startDate).toBe('2027-06-14');
    expect(warningCodes(result)).toContain('compressed_plan');
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('caps at weeks.max ending at the race week, with no warning', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2026-08-03');
    const weeks = weeksOf(result);

    expect(weeks).toHaveLength(40);
    expect(weeks[39].startDate).toBe('2027-06-14');
    expect(warningCodes(result)).not.toContain('compressed_plan');
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('handles a one-week plan ending at the race week', () => {
    const result = generate(
      ownerTemplate(),
      OWNER_PROFILE,
      { ...OWNER_GOAL, raceDate: '2027-06-13' },
      OWNER_VDOT,
      '2027-06-07',
    );

    expect(result.plan.weeks).toHaveLength(1);
    expect(result.plan.weeks[0].startDate).toBe('2027-06-07');
    expect(warningCodes(result)).toContain('compressed_plan');
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('keeps the whole horizon at exactly weeks.min and at exactly weeks.max', () => {
    const atMin = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2027-02-01');
    expect(atMin.plan.weeks).toHaveLength(20);
    expect(atMin.plan.weeks[0].startDate).toBe('2027-02-01');
    expect(warningCodes(atMin)).not.toContain('compressed_plan');

    const atMax = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2026-09-14');
    expect(atMax.plan.weeks).toHaveLength(40);
    expect(atMax.plan.weeks[0].startDate).toBe('2026-09-14');
    expect(warningCodes(atMax)).not.toContain('compressed_plan');
  });

  it('fails closed when the race is before the first plan week', () => {
    const run = (): GeneratePlanResult =>
      generate(
        ownerTemplate(),
        OWNER_PROFILE,
        { ...OWNER_GOAL, raceDate: '2026-11-22' },
        OWNER_VDOT,
      );

    expect(run).toThrow(RangeError);
    expect(run).toThrow(/raceDate/);
  });
});

describe('generatePlan — phases, recovery weeks and the taper (REQ-F04-3)', () => {
  it('puts the taper at the end and a recovery week every fourth week (never a taper week)', () => {
    const weeks = weeksOf(generate());

    expect(weeks.slice(27).map((week) => week.phase)).toEqual(['taper', 'taper', 'taper']);
    expect(weeks.slice(0, 27).every((week) => week.phase !== 'taper')).toBe(true);
    for (const week of weeks) {
      const expected = week.phase !== 'taper' && week.weekNo % 4 === 0;
      expect(week.isRecovery, `week ${week.weekNo}`).toBe(expected);
    }
  });

  it('assigns every week one of the four phases in template declaration order', () => {
    const weeks = weeksOf(generate());
    const order = weeks.map((week) => week.phase);

    expect(order.indexOf('build')).toBeGreaterThan(order.lastIndexOf('base'));
    expect(order.indexOf('peak')).toBeGreaterThan(order.lastIndexOf('build'));
    expect(order.every((phase) => PLANNER_LIMITS.planPhases.includes(phase))).toBe(true);
  });

  it('scales a recovery week to the recoveryWeekFactor of the previous non-recovery week', () => {
    const weeks = weeksOf(generate());

    for (const [index, week] of weeks.entries()) {
      const previous = previousNonRecovery(weeks, index);
      if (!week.isRecovery || previous < 0) {
        continue;
      }
      const expected = weeks[previous].plannedKm * 0.7;
      expect(Math.abs(week.plannedKm - expected)).toBeLessThanOrEqual(0.15);
    }
  });

  it('keeps every non-recovery week within the +10 % rule unless the share flag allows it', () => {
    const weeks = weeksOf(generate());

    for (const [index, week] of weeks.entries()) {
      const previous = previousNonRecovery(weeks, index);
      if (previous < 0 || week.isRecovery) {
        continue;
      }
      const shareAllowed = week.plannedKm > 0 && longKmOf(week) / week.plannedKm > 0.6;
      if (shareAllowed) {
        continue;
      }
      expect(
        week.plannedKm,
        `week ${week.weekNo} rose above the +10 % cap from ${weeks[previous].plannedKm}`,
      ).toBeLessThanOrEqual(weeks[previous].plannedKm * 1.1);
    }
  });

  it('honours taperWeeks = 0 and every-week recovery', () => {
    const noTaper = generate(templateWithConstraints({ taperWeeks: 0 })).plan.weeks;
    expect(noTaper.every((week) => week.phase !== 'taper')).toBe(true);

    const everyWeek = generate(templateWithConstraints({ recoveryWeekEvery: 1 })).plan.weeks;
    expect(
      everyWeek.filter((week) => week.phase !== 'taper').every((week) => week.isRecovery),
    ).toBe(true);
    expect(everyWeek.length).toBe(30);
  });
});

describe('generatePlan — distances (REQ-F04-4, REQ-F04-5)', () => {
  it('grows the long run by stepKm from the resolved start value up to the peak', () => {
    const weeks = weeksOf(generate());
    const longKm = weeks.map((week) => roundKm(longKmOf(week)));

    // `max(longestRecentRunKm + 1, 10)` = 13 km in week 1, +1 km per week, held at 30 km.
    expect(longKm[0]).toBe(13);
    expect(longKm[1]).toBe(14);
    expect(Math.max(...longKm)).toBe(30);
  });

  it('resolves progress, progress-N and fill against the week slot target', () => {
    const weeks = weeksOf(generate());

    const fillWeek = weeks.find((week) =>
      week.sessions.some((session) => session.templateSessionId === 'q-base-strides'),
    );
    const fillSession = fillWeek?.sessions.find(
      (session) => session.templateSessionId === 'q-base-strides',
    );
    expect(fillSession?.plannedDistanceM).toBe(6000);

    const tempoWeek = weeks.find((week) =>
      week.sessions.some((session) => session.templateSessionId === 'q-base-tempo'),
    );
    const tempoSession = tempoWeek?.sessions.find(
      (session) => session.templateSessionId === 'q-base-tempo',
    );
    expect(tempoSession?.plannedDistanceM).toBe(6000);

    const peakWeek = weeks.find((week) =>
      week.sessions.some((session) => session.templateSessionId === 'l-mp-finish'),
    );
    expect(peakWeek).toBeDefined();
    const mpFinish = peakWeek?.sessions.find(
      (session) => session.templateSessionId === 'l-mp-finish',
    );
    // `progress-8` plus the fixed 8 km marathon finish is the week's long-run target.
    expect(mpFinish?.plannedDistanceM).toBe(
      Math.round(roundKm(longKmOf(peakWeek as PlanWeek)) * 1000),
    );
  });

  it('holds the start value when progression stepKm is 0 and reports the ramp', () => {
    const template = templateSchema.parse({
      ...TEMPLATE_INPUT,
      progression: { ...TEMPLATE_INPUT.progression, long: { startKm: 13, peakKm: 30, stepKm: 0 } },
    });
    const result = generate(template);
    const rampedWeeks = result.plan.weeks.filter(
      (week) => !week.isRecovery && week.phase !== 'taper' && fixedTestKm(week) === 0,
    );
    const longKm = rampedWeeks.map((week) => roundKm(longKmOf(week)));

    expect(rampedWeeks.length).toBeGreaterThan(0);
    expect(new Set(longKm)).toEqual(new Set([13]));
    // Week 17 carries the half-marathon test, whose fixed distance alone exceeds the +10 % cap: the
    // shrink runs to the 0.1 km floor instead of keeping the 13 km template target beside it (R-02).
    const testWeek = result.plan.weeks[16];
    expect(fixedTestKm(testWeek)).toBe(21.1);
    expect(longKmOf(testWeek)).toBeCloseTo(0.1, 10);
    expect(warningCodes(result)).toContain('volume_ramp_unreachable');
  });

  it('reports an unreachable ramp when no weekly increase is allowed', () => {
    const result = generate(templateWithConstraints({ maxWeeklyIncreasePct: 0 }));

    expect(warningCodes(result)).toContain('volume_ramp_unreachable');
    expect(warningCodes(result)).not.toContain('long_run_share_above_limit');
  });

  it('never feeds volumeReadiness a degenerate average for a brand-new runner', () => {
    // B-03-11 / DR-50 A7: `avgWeeklyKm4w` is seeded with the week-1 volume, so the fail-closed
    // model never raises for a runner who has no 4-week average yet.
    const result = generate(ownerTemplate(), { ...OWNER_PROFILE, avgWeeklyKm4w: 0 });

    expect(result.plan.weeks.length).toBe(30);
    expect(planSchema.safeParse(result.plan).success).toBe(true);
    expect(warningCodes(result)).not.toContain('compressed_plan');
  });

  it('reports the peak-week long-run share above the template flag', () => {
    const result = generate();

    expect(warningCodes(result)).toContain('long_run_share_above_limit');
  });

  it('sums the week volume from the run sessions rounded half-up to 0.1 km', () => {
    for (const week of weeksOf(generate())) {
      const meters = runSessions(week).reduce((sum, session) => sum + session.plannedDistanceM, 0);
      expect(week.plannedKm).toBe(Math.floor(meters / 100 + 0.5) / 10);
    }
  });
});

describe('generatePlan — paces and the VDOT blend (REQ-F04-6, REQ-F04-7)', () => {
  it('resolves every pace token to an integer 1-3600 s/km and keeps the source label', () => {
    const result = generate();

    for (const week of weeksOf(result)) {
      for (const session of week.sessions) {
        if (session.slot === 'strength') {
          expect(session.targets).toEqual([]);
          continue;
        }
        expect(session.targets.length).toBeGreaterThan(0);
        for (const target of session.targets) {
          expect(parsePaceToken(target.label)).not.toBeNull();
          expect(target.label.length).toBeLessThanOrEqual(50);
          expect(Number.isInteger(target.paceSecPerKm)).toBe(true);
          expect(target.paceSecPerKm).toBeGreaterThanOrEqual(1);
          expect(target.paceSecPerKm).toBeLessThanOrEqual(3600);
        }
      }
    }
  });

  it('uses the current fitness in week 1 and the goal pace where the plan uses it', () => {
    const result = generate();
    const paces = trainingPaces(OWNER_VDOT.currentVdot);
    const easySlow = runSessions(result.plan.weeks[0])
      .flatMap((session) => session.targets)
      .filter((target) => target.label === 'easy_slow');

    expect(easySlow.length).toBeGreaterThan(0);
    for (const target of easySlow) {
      expect(target.paceSecPerKm).toBe(paces.easySlow);
    }

    const goalTarget = result.plan.weeks
      .flatMap((week) => runSessions(week))
      .flatMap((session) => session.targets)
      .find((target) => target.label === 'goal');
    expect(goalTarget?.paceSecPerKm).toBe(Math.floor(14400 / (42195 / 1000) + 0.5));
  });

  it('blends the effective fitness monotonically and caps it at the realistic rate', () => {
    const result = generate();
    const perWeek = result.plan.weeks.map((week) => {
      const target = runSessions(week)
        .flatMap((session) => session.targets)
        .find((candidate) => candidate.label === 'easy_slow');
      return target === undefined ? null : target.paceSecPerKm;
    });

    for (const [index, pace] of perWeek.entries()) {
      const previous = index === 0 ? null : perWeek[index - 1];
      if (pace === null || previous === null) {
        continue;
      }
      // A higher VDOT is a faster (smaller) pace: the blend never slows the target down.
      expect(pace).toBeLessThanOrEqual(previous);
    }

    const capped = trainingPaces(OWNER_VDOT.currentVdot + FITNESS_CONFIG.realisticMaxRate * 29);
    const fastest = Math.min(...perWeek.filter((pace): pace is number => pace !== null));
    expect(fastest).toBeGreaterThanOrEqual(capped.easySlow);
  });

  it('keeps the current fitness when the goal is not an improvement', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, time_s: 18000 });
    const paces = trainingPaces(OWNER_VDOT.currentVdot);

    for (const week of weeksOf(result)) {
      for (const target of runSessions(week).flatMap((session) => session.targets)) {
        if (target.label !== 'easy_slow') {
          continue;
        }
        expect(target.paceSecPerKm).toBe(paces.easySlow);
      }
    }
  });

  it('applies a token offset to the resolved pace', () => {
    const template = templateSchema.parse({
      ...TEMPLATE_INPUT,
      sessions: [
        {
          id: 'q-offset',
          phase: 'base',
          slot: 'quality',
          kind: 'quality',
          segments: [{ type: 'tempo', distanceKm: 'fill', pace: 'threshold+5s' }],
        },
        ...TEMPLATE_INPUT.sessions.filter((session) => session.slot === 'long'),
        ...TEMPLATE_INPUT.sessions.filter(
          (session) => session.phase !== 'base' && session.slot === 'quality',
        ),
      ],
      tests: [],
    });
    const result = generate(template, OWNER_PROFILE, OWNER_GOAL, {
      currentVdot: 29.72,
      confidence: 'measured',
    });
    const paces = trainingPaces(29.72);
    const firstWeek = result.plan.weeks[0];
    const offsetTarget = firstWeek.sessions
      .flatMap((session) => session.targets)
      .find((target) => target.label === 'threshold+5s');

    expect(offsetTarget?.paceSecPerKm).toBe(paces.threshold + 5);
  });
});

describe('generatePlan — sessions, strength and tests (REQ-F04-8, REQ-F04-9)', () => {
  it('places one quality session on Saturday and one long session on Sunday', () => {
    const result = generate();

    for (const week of weeksOf(result)) {
      const saturday = sessionsOn(week, 'sat');
      const sunday = sessionsOn(week, 'sun');

      expect(saturday).toHaveLength(1);
      expect(sunday).toHaveLength(1);
      expect(saturday[0].slot).toBe('quality');
      expect(sunday[0].slot).toBe('long');
      expect(isValidLocalDate(saturday[0].date)).toBe(true);
      expect(isValidLocalDate(sunday[0].date)).toBe(true);
      expect(sunday[0].date > saturday[0].date).toBe(true);
    }
    // Monday-based weekday placement: Saturday is +5 days and Sunday +6 from the week start.
    expect(sessionsOn(result.plan.weeks[0], 'sat')[0].date).toBe('2026-11-28');
    expect(sessionsOn(result.plan.weeks[0], 'sun')[0].date).toBe('2026-11-29');
  });

  it('adds one strength session per profile strength day with templates A, B and C', () => {
    const result = generate();
    const firstWeek = result.plan.weeks[0];
    const strength = sessionsIn(firstWeek, 'strength');

    expect(strength.map((session) => session.day)).toEqual(['mon', 'wed', 'thu']);
    expect(strength.map((session) => session.strengthTemplate)).toEqual(['A', 'B', 'C']);
    expect(strength.map((session) => session.title)).toEqual([
      'Strength A',
      'Strength B',
      'Strength C',
    ]);
    for (const session of strength) {
      expect(session.plannedDistanceM).toBe(0);
      expect(session.targets).toEqual([]);
      expect(session.templateSessionId).toBeNull();
      expect(session.kind).toBe('strength');
    }
  });

  it('skips a strength day that already carries a run session', () => {
    const result = generate(ownerTemplate(), { ...OWNER_PROFILE, strengthDays: ['sat', 'mon'] });
    const firstWeek = result.plan.weeks[0];

    expect(sessionsIn(firstWeek, 'strength').map((session) => session.day)).toEqual(['mon']);
    expect(sessionsOn(firstWeek, 'sat')).toHaveLength(1);
  });

  it('places the fraction test at roundHalfUp(0.55 × totalWeeks)', () => {
    const result = generate();
    const testWeek = result.plan.weeks[16];

    expect(testWeek.weekNo).toBe(17);
    const session = testWeek.sessions.find((candidate) => candidate.title === 'Half marathon test');
    expect(session).toBeDefined();
    expect(session?.slot).toBe('quality');
    expect(session?.day).toBe('sat');
    expect(session?.kind).toBe('race');
    expect(session?.plannedDistanceM).toBe(21097);
    expect(session?.templateSessionId).toBeNull();
    expect(session?.targets).toHaveLength(1);
    expect(session?.targets[0].label).toBe('current_race');
    // The template quality session is dropped on a week whose quality day carries a test.
    expect(testWeek.sessions.filter((candidate) => candidate.day === 'sat')).toHaveLength(1);
  });

  it('adds the week-1 5K time trial for stale fitness and replaces the quality session', () => {
    const result = generate();
    const firstWeek = result.plan.weeks[0];
    const saturday = sessionsOn(firstWeek, 'sat');

    expect(saturday).toHaveLength(1);
    expect(saturday[0].kind).toBe('time_trial');
    expect(saturday[0].title).toBe('5K time trial');
    expect(saturday[0].plannedDistanceM).toBe(5000);
    expect(saturday[0].targets).toHaveLength(1);
    expect(saturday[0].targets[0].label).toBe('current_race');
    expect(warningCodes(result)).toContain('stale_fitness');
  });

  it('adds no time trial when the fitness estimate is measured', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
      currentVdot: 34,
      confidence: 'measured',
    });
    const firstWeek = result.plan.weeks[0];

    expect(firstWeek.sessions.some((session) => session.kind === 'time_trial')).toBe(false);
    expect(sessionsOn(firstWeek, 'sat')[0].templateSessionId).toBe('q-base-strides');
    expect(warningCodes(result)).not.toContain('stale_fitness');
  });

  it('resolves an integer test week and clamps a week beyond the plan', () => {
    const template = templateSchema.parse({
      ...TEMPLATE_INPUT,
      tests: [
        { week: 30, kind: 'race', distance_m: 42195, label: 'Goal race' },
        { week: 40, kind: 'grace', distance_m: 5000, label: 'Late test' },
      ],
    });
    const result = generate(template);
    const lastWeek = result.plan.weeks[29];

    expect(lastWeek.sessions.some((session) => session.title === 'Goal race')).toBe(true);
    expect(lastWeek.sessions.some((session) => session.title === 'Late test')).toBe(true);
    expect(lastWeek.sessions.find((s) => s.title === 'Goal race')?.targets[0].label).toBe('goal');
    expect(lastWeek.sessions.find((s) => s.title === 'Late test')?.targets[0].label).toBe(
      'current_race',
    );
  });

  it('never exceeds the 14-session week bound', () => {
    const tests = Array.from({ length: 20 }, (_unused, index) => ({
      week: 5,
      kind: 'check',
      distance_m: 1000 + index,
      label: `Check ${index + 1}`,
    }));
    const template = templateSchema.parse({ ...TEMPLATE_INPUT, tests });
    const result = generate(template);
    const week = result.plan.weeks[4];

    expect(week.sessions.length).toBeLessThanOrEqual(14);
    expect(week.sessions.some((session) => session.slot === 'long')).toBe(true);
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('gives every session a unique deterministic ULID', () => {
    const result = generate();
    const ids = result.plan.weeks.flatMap((week) => week.sessions.map((session) => session.id));

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(id))).toBe(true);
  });

  it('keeps template strings as inert data', () => {
    const template = templateSchema.parse({
      ...TEMPLATE_INPUT,
      sessions: [
        {
          id: 'q-xss',
          phase: 'base',
          slot: 'quality',
          kind: '<script>alert(1)</script>',
          segments: [{ type: 'easy', distanceKm: 'fill', pace: 'easy_slow' }],
        },
        ...TEMPLATE_INPUT.sessions.filter((session) => session.slot === 'long'),
        ...TEMPLATE_INPUT.sessions.filter(
          (session) => session.phase !== 'base' && session.slot === 'quality',
        ),
      ],
      tests: [{ week: 3, kind: 'race', distance_m: 5000, label: '<script>alert(1)</script>' }],
    });
    const result = generate(template);
    const scripted = result.plan.weeks
      .flatMap((week) => week.sessions)
      .filter((session) => session.title.includes('<script>'));

    expect(scripted.length).toBeGreaterThan(0);
    for (const session of scripted) {
      expect(typeof session.title).toBe('string');
      expect(session.title.length).toBeLessThanOrEqual(200);
    }
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('drops a template quality session for a week that carries a test', () => {
    const result = generate();
    const testWeek = result.plan.weeks[16];
    const templateQualitySessions = testWeek.sessions.filter(
      (session) => session.templateSessionId !== null && session.slot === 'quality',
    );

    expect(templateQualitySessions).toEqual([]);
  });
});

describe('generatePlan — output Plan and warnings (REQ-F04-10, REQ-F04-11)', () => {
  it('fills the plan envelope deterministically', () => {
    const { plan } = generate();

    expect(plan.schemaVersion).toBe(1);
    expect(plan.createdAt).toBe('2026-11-23T00:00:00.000Z');
    expect(plan.updatedAt).toBe(plan.createdAt);
    expect(plan.deletedAt).toBeNull();
    expect(plan.templateId).toBe('marathon-2day-v1');
    expect(plan.version).toBe(1);
    expect(plan.inputHash.startsWith('fnv1a32:')).toBe(true);
    expect(plan.inputHash.length).toBeLessThanOrEqual(128);
  });

  it('changes the input hash when an input changes', () => {
    const first = generate().plan.inputHash;
    const second = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
      currentVdot: 30,
      confidence: 'stale',
    }).plan.inputHash;

    expect(first).not.toBe(second);
  });

  it('reports fixed English messages in the deterministic order', () => {
    const result = generate();

    expect(result.warnings.map((warning) => warning.code)).toEqual([
      'stale_fitness',
      'long_run_share_above_limit',
    ]);
    expect(result.warnings[0].weekNo).toBe(1);
    for (const warning of result.warnings) {
      expect(warning.message.length).toBeGreaterThan(0);
      expect(warning.message).not.toContain(String(OWNER_VDOT.currentVdot));
      expect(PLANNER_LIMITS.warningCodes).toContain(warning.code);
    }
  });

  it('reports compressed_plan first when base weeks are dropped', () => {
    const result = generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2027-02-08');

    expect(result.warnings[0].code).toBe('compressed_plan');
    expect(result.warnings[0].weekNo).toBe(1);
  });

  it('needs no warning when the plan fits, the fitness is measured and the share is allowed', () => {
    const result = generate(
      templateWithConstraints({ allowLongRunShareAbove: 1 }),
      OWNER_PROFILE,
      {
        ...OWNER_GOAL,
      },
      { currentVdot: 29.72, confidence: 'measured' },
    );

    expect(result.warnings).toEqual([]);
  });
});

describe('generatePlan — invalid input (REQ-F04-1)', () => {
  const cases: Array<[string, () => unknown]> = [
    ['template', () => generate('not a template' as unknown as Template)],
    ['template', () => generate(null as unknown as Template)],
    ['template', () => generate({} as unknown as Template)],
    ['now', () => generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2026-13-01')],
    [
      'now',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_VDOT, '2026-11-23T00:00:00Z'),
    ],
    [
      'raceDate',
      () => generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, raceDate: '2027-02-30' }),
    ],
    [
      'distance_m',
      () => generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, distance_m: 0 }),
    ],
    [
      'distance_m',
      () => generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, distance_m: Number.NaN }),
    ],
    [
      'distance_m',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, {
          ...OWNER_GOAL,
          distance_m: Number.POSITIVE_INFINITY,
        }),
    ],
    ['time_s', () => generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, time_s: -1 })],
    [
      'time_s',
      () => generate(ownerTemplate(), OWNER_PROFILE, { ...OWNER_GOAL, time_s: Number.NaN }),
    ],
    [
      'currentVdot',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
          currentVdot: 0,
          confidence: 'stale',
        }),
    ],
    [
      'currentVdot',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
          currentVdot: -3,
          confidence: 'stale',
        }),
    ],
    [
      'currentVdot',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
          currentVdot: Number.NaN,
          confidence: 'stale',
        }),
    ],
    [
      'currentVdot',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
          currentVdot: Number.POSITIVE_INFINITY,
          confidence: 'stale',
        }),
    ],
    [
      'confidence',
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, {
          currentVdot: 30,
          confidence: 'maybe' as 'stale',
        }),
    ],
    ['avgWeeklyKm4w', () => generate(ownerTemplate(), { ...OWNER_PROFILE, avgWeeklyKm4w: -1 })],
    [
      'avgWeeklyKm4w',
      () => generate(ownerTemplate(), { ...OWNER_PROFILE, avgWeeklyKm4w: Number.NaN }),
    ],
    [
      'longestRecentRunKm',
      () => generate(ownerTemplate(), { ...OWNER_PROFILE, longestRecentRunKm: -0.5 }),
    ],
    [
      'strengthDays',
      () =>
        generate(ownerTemplate(), {
          ...OWNER_PROFILE,
          strengthDays: 'mon' as unknown as readonly string[],
        }),
    ],
    [
      'strengthDays',
      () => generate(ownerTemplate(), { ...OWNER_PROFILE, strengthDays: ['funday'] }),
    ],
    ['profile', () => generate(ownerTemplate(), null as unknown as FitnessProfileLike)],
    ['goal', () => generate(ownerTemplate(), OWNER_PROFILE, null as unknown as GoalLike)],
    [
      'vdotInfo',
      () => generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, 30 as unknown as VdotInfo),
    ],
    ['template', () => generate(Symbol('template') as unknown as Template)],
  ];

  it.each(cases)('rejects a bad %s with a RangeError naming the argument', (argument, run) => {
    let caught: unknown;
    try {
      run();
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    expect((caught as RangeError).message).toContain(argument);
  });

  it('never throws a TypeError for a hostile cast', () => {
    const hostile: Array<() => unknown> = [
      () => generate(Symbol('t') as unknown as Template),
      () => generate(ownerTemplate(), Symbol('p') as unknown as FitnessProfileLike),
      () => generate(ownerTemplate(), OWNER_PROFILE, Symbol('g') as unknown as GoalLike),
      () =>
        generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, Symbol('v') as unknown as VdotInfo),
      () =>
        generate(
          ownerTemplate(),
          OWNER_PROFILE,
          OWNER_GOAL,
          OWNER_VDOT,
          Symbol('n') as unknown as string,
        ),
    ];

    for (const run of hostile) {
      expect(run).toThrow(RangeError);
    }
  });
});

describe('generatePlan — recovery base and reconciliation (R-01, AC-F04-13)', () => {
  it('scales every recovery week to the previous non-recovery week at the recovery factor', () => {
    const weeks = generate().plan.weeks;

    expect(recoveryViolations(weeks, 0.7)).toEqual([]);
    for (const [index, week] of weeks.entries()) {
      if (!week.isRecovery) {
        continue;
      }
      const previous = weeks[previousNonRecovery(weeks, index)];
      // The base is the previous non-recovery week's delivered template-derived distance.
      expect(scalableKm(previous)).toBe(previous.plannedKm);
      expect(week.plannedKm).toBeCloseTo(roundKm(scalableKm(previous) * 0.7), 10);
      // One half-up step at most: the per-segment rounding never accumulates.
      expect(Math.abs(week.plannedKm - scalableKm(previous) * 0.7)).toBeLessThanOrEqual(0.05);
      // The long run keeps its own pin; the quality run holds 6.0 km x 0.7 = 4.2 km.
      expect(roundKm(longKmOf(week))).toBe(roundKm(roundKm(longKmOf(previous)) * 0.7));
      if (fixedTestKm(previous) === 0) {
        expect(
          sessionsIn(week, 'quality').map((session) => roundKm(session.plannedDistanceM / 1000)),
        ).toEqual([4.2]);
      }
      expect(week.plannedKm).toBeLessThanOrEqual(previous.plannedKm);
    }

    // The published pins do not move.
    expect(weeks[0].plannedKm).toBe(18);
    expect(weeks[3].plannedKm).toBe(14.7);
    expect(roundKm(longKmOf(weeks[16]))).toBe(15.2);
  });

  it('never re-introduces a slot the previous week delivered as a fixed test', () => {
    const template = templateWithConstraints({ recoveryWeekEvery: 2, recoveryWeekFactor: 0.5 });
    const result = generate(template);
    const weeks = result.plan.weeks;

    expect(recoveryViolations(weeks, 0.5)).toEqual([]);
    // Week 1 carries the stale 5K time trial instead of a quality session, so the base is 13.0 km.
    expect(testSessions(weeks[0])).toHaveLength(1);
    expect(
      sessionsIn(weeks[0], 'quality').filter((session) => session.templateSessionId !== null),
    ).toHaveLength(0);
    expect(roundKm(longKmOf(weeks[0]))).toBe(13);
    expect(testSessions(weeks[1])).toHaveLength(0);
    // Week 2 therefore scales the long run only: 6.5 km total, the quality session on the floor.
    expect(scalableKm(weeks[1])).toBe(6.5);
    expect(Math.abs(scalableKm(weeks[1]) - scalableKm(weeks[0]) * 0.5)).toBeLessThanOrEqual(0.05);
    expect(roundKm(longKmOf(weeks[1]))).toBe(6.4);
    expect(sessionsIn(weeks[1], 'quality').map((session) => session.plannedDistanceM)).toEqual([
      100,
    ]);
    // Week 18 follows the half-marathon test week 17: 15.2 x 0.5 = 7.6 km.
    expect(testSessions(weeks[16])).toHaveLength(1);
    expect(scalableKm(weeks[16])).toBe(15.2);
    expect(scalableKm(weeks[17])).toBe(7.6);
    expect(planSchema.safeParse(result.plan).success).toBe(true);
    // Determinism survives the new path.
    expect(JSON.stringify(generate(template).plan)).toBe(JSON.stringify(result.plan));
  });

  it('lands on the 0.1 km grid at a phase boundary and after a test week', () => {
    const template = templateWithConstraints({ recoveryWeekEvery: 3 });
    const weeks = generate(template).plan.weeks;

    expect(recoveryViolations(weeks, 0.7)).toEqual([]);

    // Week 15 is the first build week and a recovery week: its previous non-recovery week 14 is base.
    const boundary = weeks[14];
    expect(boundary.isRecovery).toBe(true);
    expect(boundary.phase).toBe('build');
    expect(weeks[13].phase).toBe('base');
    expect(boundary.plannedKm).toBe(roundKm(scalableKm(weeks[13]) * 0.7));
    expect(sessionsIn(boundary, 'quality')).toHaveLength(1);

    // Week 18 is a recovery week whose previous non-recovery week 17 carries the half test.
    const afterTest = weeks[17];
    expect(afterTest.isRecovery).toBe(true);
    expect(testSessions(weeks[16])).toHaveLength(1);
    expect(scalableKm(afterTest)).toBe(roundKm(scalableKm(weeks[16]) * 0.7));
    expect(Math.abs(scalableKm(afterTest) - scalableKm(weeks[16]) * 0.7)).toBeLessThanOrEqual(0.05);
  });

  it('keeps a recovery week at or below the week it recovers, sessions at 0.1 km or more', () => {
    const fixtures: ReadonlyArray<{ factor: number; result: GeneratePlanResult }> = [
      { factor: 0.7, result: generate() },
      {
        factor: 0.5,
        result: generate(
          templateWithConstraints({ recoveryWeekEvery: 2, recoveryWeekFactor: 0.5 }),
        ),
      },
      { factor: 0.7, result: generate(templateWithConstraints({ recoveryWeekEvery: 3 })) },
      {
        factor: 0.6,
        result: generate(
          templateWithConstraints({ recoveryWeekEvery: 5, recoveryWeekFactor: 0.6 }),
        ),
      },
      { factor: 0.6, result: generate(templateWithConstraints({ recoveryWeekFactor: 0.6 })) },
      { factor: 0.8, result: generate(templateWithConstraints({ recoveryWeekFactor: 0.8 })) },
      { factor: 0.7, result: generate(templateWithConstraints({ recoveryWeekEvery: 1 })) },
      {
        factor: 0.7,
        result: generate(ownerTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_MEASURED),
      },
    ];

    for (const [index, fixture] of fixtures.entries()) {
      const weeks = fixture.result.plan.weeks;
      expect(recoveryViolations(weeks, fixture.factor), `fixture ${index}`).toEqual([]);
      for (const week of weeks) {
        for (const session of runSessions(week)) {
          expect(
            session.plannedDistanceM,
            `fixture ${index} week ${week.weekNo}`,
          ).toBeGreaterThanOrEqual(100);
        }
        expect(week.plannedKm).toBeCloseTo(plannedKmOf(week), 10);
      }
      expect(planSchema.safeParse(fixture.result.plan).success).toBe(true);
    }
  });

  it('holds over a deterministic sweep of factors, cadences, rates and ramps', () => {
    const random = mulberry32(0x0104_1301);
    const pick = (values: readonly number[]): number =>
      values[Math.floor(random() * values.length)] as number;
    const failures: string[] = [];

    for (let caseIndex = 0; caseIndex < 40; caseIndex += 1) {
      const factor = pick([0.6, 0.7, 0.8]);
      const every = pick([2, 3, 4, 5]);
      const pct = pick([5, 10, 15]);
      const stepKm = pick([0, 1, 2]);
      const template = templateSchema.parse({
        ...TEMPLATE_INPUT,
        constraints: {
          ...TEMPLATE_INPUT.constraints,
          recoveryWeekEvery: every,
          recoveryWeekFactor: factor,
          maxWeeklyIncreasePct: pct,
        },
        progression: {
          ...TEMPLATE_INPUT.progression,
          long: { ...TEMPLATE_INPUT.progression.long, stepKm },
        },
        tests:
          caseIndex % 3 === 0
            ? [{ week: 6, kind: 'race', distance_m: 21_097, label: 'Sweep half test' }]
            : [],
      });
      const vdotInfo: VdotInfo =
        caseIndex % 2 === 0 ? OWNER_VDOT : { currentVdot: 34, confidence: 'measured' };
      const label = `case ${caseIndex} (factor ${factor}, every ${every}, pct ${pct}, step ${stepKm})`;

      let result: GeneratePlanResult;
      try {
        result = generate(template, OWNER_PROFILE, OWNER_GOAL, vdotInfo);
      } catch (error) {
        failures.push(`${label}: threw ${String(error)}`);
        continue;
      }

      for (const violation of recoveryViolations(result.plan.weeks, factor)) {
        failures.push(`${label}: ${violation}`);
      }
      for (const week of result.plan.weeks) {
        if (week.plannedKm !== plannedKmOf(week)) {
          failures.push(
            `${label}: week ${week.weekNo} plannedKm ${week.plannedKm} is off the grid`,
          );
        }
        for (const session of runSessions(week)) {
          if (session.plannedDistanceM < 100) {
            failures.push(`${label}: week ${week.weekNo} ${session.slot} below 0.1 km`);
          }
        }
      }
      if (!planSchema.safeParse(result.plan).success) {
        failures.push(`${label}: planSchema rejected the plan`);
      }
    }

    expect(failures.slice(0, 20), `${failures.length} sweep violation(s)`).toEqual([]);
    expect(failures).toHaveLength(0);
  });
});

describe('generatePlan — fixed-test carve-out and shrink to the floor (R-02, AC-F04-14)', () => {
  /** The gate's fixture: the owner template with a fixed 26 km test in week 6. */
  function testWeekTemplate(): Template {
    return templateWithTests([
      { week: 6, kind: 'race', distance_m: 26_000, label: '26 km test week 6' },
    ]);
  }

  it('shrinks the long run to the 0.1 km floor instead of keeping the template targets', () => {
    const result = generate(testWeekTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_MEASURED);
    const week = result.plan.weeks[5];
    const previous = result.plan.weeks[4];

    expect(week.weekNo).toBe(6);
    expect(previous.isRecovery).toBe(false);
    expect(fixedTestKm(week)).toBe(26);
    // 26.0 km test + 0.1 km long-run floor = 26.1 km, not the 44.0 km a kept 18 km long run gives.
    expect(week.plannedKm).toBeCloseTo(26.1, 10);
    expect(week.plannedKm).toBeLessThanOrEqual(26.2);
    expect(longKmOf(week)).toBeCloseTo(0.1, 10);
    expect(sessionsIn(week, 'long')).toHaveLength(1);
    expect(sessionsIn(week, 'long')[0].templateSessionId).toBe('l-easy');
    expect(plannedKmOf(week)).toBeCloseTo(week.plannedKm, 10);

    // REQ-F04-5 (c1) and (c2): the remainder respects the cap, the overshoot is bounded by the test.
    expect(week.plannedKm - fixedTestKm(week)).toBeLessThanOrEqual(previous.plannedKm * 1.1 + 0.11);
    expect(week.plannedKm).toBeLessThanOrEqual(previous.plannedKm * 1.1 + 26 + 0.11);
    expect(volumeRuleViolations(result.plan, 10, 0.6)).toEqual([]);

    // No fifth warning code: every warning stays inside the contracted four.
    for (const warning of result.warnings) {
      expect(PLANNER_LIMITS.warningCodes).toContain(warning.code);
    }
    expect(planSchema.safeParse(result.plan).success).toBe(true);
  });

  it('stops shrinking as soon as the week fits the cap', () => {
    const weeks = generate().plan.weeks;
    const week = weeks[16];
    const previous = weeks[14];

    expect(week.isRecovery).toBe(false);
    expect(weeks[15].isRecovery).toBe(true);
    expect(previous.isRecovery).toBe(false);
    expect(fixedTestKm(week)).toBe(21.1);
    // 21.097 km test + 15.2 km long run = 36.3 km = the cap exactly: the shrink stopped there.
    expect(roundKm(longKmOf(week))).toBe(15.2);
    expect(longKmOf(week)).toBeGreaterThan(0.1);
    expect(week.plannedKm).toBeCloseTo(36.3, 10);
    expect(week.plannedKm).toBeLessThanOrEqual(previous.plannedKm * 1.1 + 0.11);
  });

  it('keeps the template targets when the template pins the session above the 0.1 km floor', () => {
    // The `build` long session carries `progress-4` beside a fixed 4 km marathon finish, so its
    // minimum distance is 4.1 km: no target adjustment can reach the 0.1 km floor there and the
    // template's own targets stay (that volume is template-authored, not planner-chosen).
    const template = templateSchema.parse({
      ...TEMPLATE_INPUT,
      progression: { ...TEMPLATE_INPUT.progression, long: { startKm: 13, peakKm: 30, stepKm: 0 } },
      sessions: TEMPLATE_INPUT.sessions.map((session) =>
        session.id === 'l-build'
          ? {
              ...session,
              segments: [
                { type: 'easy', distanceKm: 'progress-4', pace: 'easy_slow' },
                { type: 'marathon', distanceKm: 4, pace: 'marathon-10s' },
              ],
            }
          : session,
      ),
    });
    const weeks = generate(template, OWNER_PROFILE, OWNER_GOAL, OWNER_MEASURED).plan.weeks;
    const week = weeks[16];
    const previous = weeks[14];

    expect(roundKm(longKmOf(week))).toBe(13);
    expect(week.plannedKm).toBeCloseTo(34.1, 10);
    expect(week.plannedKm - fixedTestKm(week)).toBeLessThanOrEqual(previous.plannedKm * 1.1 + 0.11);
    expect(week.plannedKm).toBeLessThanOrEqual(previous.plannedKm * 1.1 + 21.1 + 0.11);
  });

  it('bites when the template targets are kept beside a fixed test (bite control)', () => {
    const plan = generate(testWeekTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_MEASURED).plan;
    const mutated = {
      ...plan,
      weeks: plan.weeks.map((week) =>
        week.weekNo === 6
          ? {
              ...week,
              plannedKm: 44,
              sessions: week.sessions.map((session) =>
                session.slot === 'long' ? { ...session, plannedDistanceM: 18_000 } : session,
              ),
            }
          : week,
      ),
    };

    const violations = volumeRuleViolations(mutated, 10, 0.6);
    expect(violations.some((violation) => violation.includes('(c3)'))).toBe(true);
  });

  it('bites on a planner-caused overshoot (bite control)', () => {
    const plan = generate().plan;
    const mutated = {
      ...plan,
      weeks: plan.weeks.map((week) => (week.weekNo === 7 ? { ...week, plannedKm: 40 } : week)),
    };

    const violations = volumeRuleViolations(mutated, 10, 0.6);
    expect(violations.some((violation) => violation.includes('(c1)'))).toBe(true);
    expect(violations.some((violation) => violation.includes('(c2)'))).toBe(true);
  });
});
