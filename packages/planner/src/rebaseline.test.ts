import { describe, expect, it } from 'vitest';

import { trainingPaces } from '@coach/fitness';
import type { TrainingPaces } from '@coach/fitness';
import { planSchema } from '@coach/shared';
import type { Plan, PlannedSession, PlannedTarget, PlanWeek } from '@coach/shared';

import { diffPlans } from './diff';
import { generatePlan } from './generate-plan';
import type { FitnessProfileLike, GoalLike, VdotInfo } from './generate-plan';
import { parsePaceToken } from './pace-token';
import type { PaceBase } from './pace-token';
import { parseTemplate } from './parse-template';
import { rebaselinePlan } from './rebaseline';

/**
 * The F06 re-baseline suite (REQ-F06-3 … REQ-F06-9, AC-F06-3 … AC-F06-9).
 *
 * The plan under test is a real `generatePlan` result from a synthetic eight-week template whose
 * sessions carry every label form the feature has to distinguish: the six VDOT-derived tokens
 * (`easy_slow`, `easy_fast`, `marathon`, `threshold`, `interval`, `rep`, two of them with an offset),
 * `goal`, `current_race`, and strength sessions with no targets at all.
 */

/** The eight plan weeks start on these Mondays (`now = '2026-11-23'` is the first one). */
const PLAN_NOW = '2026-11-23';
const WEEK_START_DATES = [
  '2026-11-23',
  '2026-11-30',
  '2026-12-07',
  '2026-12-14',
  '2026-12-21',
  '2026-12-28',
  '2027-01-04',
  '2027-01-11',
] as const;

/** A Thursday inside week 4: weeks 1-4 are history, weeks 5-8 are future. */
const MID_PLAN_NOW = '2026-12-17';

/** The improved and the declined VDOT the card asks for (`29.72` is the fixture's current one). */
const IMPROVED_VDOT = 32;
const DECLINED_VDOT = 27;

const PROFILE: FitnessProfileLike = {
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon'],
};

const GOAL: GoalLike = { distance_m: 42195, time_s: 14_400, raceDate: '2027-01-17' };
/** The plan's own goal pace: `roundHalfUp(time_s / (distance_m / 1000))` (DR-50 A6). */
const GOAL_PACE = Math.floor(GOAL.time_s / (GOAL.distance_m / 1000) + 0.5);
const VDOT_INFO: VdotInfo = { currentVdot: 29.72, confidence: 'measured' };

/** The synthetic template: every phase, every label form, one strength day. */
const TEMPLATE_INPUT = {
  schemaVersion: 1,
  id: 'rebaseline-fixture-v1',
  name: 'Eight weeks, every label form',
  author: 'owner',
  target: { distance_m: 42195 },
  runsPerWeek: 2,
  weeks: { min: 8, ideal: 8, max: 8 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 0.6,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 30,
    taperWeeks: 0,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: ['mon'] },
  phases: [
    { name: 'base', fraction: 0.5 },
    { name: 'build', fraction: 0.25 },
    { name: 'peak', fraction: 0.25 },
  ],
  progression: {
    long: { startKm: 10, peakKm: 18, stepKm: 1 },
    quality: { startKm: 6, peakKm: 10 },
  },
  sessions: [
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
        { type: 'cruise', distanceKm: 'progress', pace: 'marathon-10s' },
        { type: 'fast', distanceKm: 1, pace: 'interval-5s' },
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
        { type: 'marathon', distanceKm: 2, pace: 'marathon' },
        { type: 'goalfinish', distanceKm: 'progress', pace: 'goal' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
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
      id: 'l-build-easy',
      phase: 'build',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_fast' }],
    },
    {
      id: 'l-peak-easy',
      phase: 'peak',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'rep+20s' }],
    },
  ],
  tests: [{ week: 'fraction:1', kind: 'race', distance_m: 21097, label: 'Half marathon test' }],
};

/** The `trainingPaces` field each VDOT-derived token reads (`goal` / `current_race` absent). */
const PACE_FIELD_BY_BASE: Readonly<Partial<Record<PaceBase, keyof TrainingPaces>>> = {
  easy_slow: 'easySlow',
  easy_fast: 'easyFast',
  marathon: 'marathon',
  threshold: 'threshold',
  interval: 'interval',
  rep: 'repetition',
};

/** The fixture plan, regenerated deterministically on demand. */
function fixturePlan(now = PLAN_NOW): Plan {
  return generatePlan(parseTemplate(JSON.stringify(TEMPLATE_INPUT)), PROFILE, GOAL, VDOT_INFO, now)
    .plan;
}

function sessionById(week: PlanWeek, sessionId: string): PlannedSession {
  const session = week.sessions.find((candidate) => candidate.id === sessionId);
  if (session === undefined) {
    throw new Error(`no session ${sessionId} in week ${week.weekNo}`);
  }
  return session;
}

function targetOf(session: PlannedSession, label: string): PlannedTarget {
  const target = session.targets.find((candidate) => candidate.label === label);
  if (target === undefined) {
    throw new Error(`no target ${label} on session ${session.id}`);
  }
  return target;
}

/** The pace a label must re-resolve to, or `null` for a goal / current-race label. */
function expectedPace(label: string, paces: TrainingPaces): number | null {
  const token = parsePaceToken(label);
  if (token === null) {
    throw new Error(`label did not parse: ${label}`);
  }
  const field = PACE_FIELD_BY_BASE[token.base];
  return field === undefined ? null : paces[field] + token.offsetSeconds;
}

/** Every week field except the target paces, for the "only paces move" assertion. */
function withoutTargets(week: PlanWeek): unknown {
  return {
    weekNo: week.weekNo,
    phase: week.phase,
    startDate: week.startDate,
    plannedKm: week.plannedKm,
    isRecovery: week.isRecovery,
    sessions: week.sessions.map((session) => ({
      id: session.id,
      weekNo: session.weekNo,
      day: session.day,
      date: session.date,
      slot: session.slot,
      kind: session.kind,
      title: session.title,
      plannedDistanceM: session.plannedDistanceM,
      strengthTemplate: session.strengthTemplate,
      templateSessionId: session.templateSessionId,
    })),
  };
}

/** The exact JSON of a plan, for the non-mutation assertions. */
function byteSnapshot(plan: Plan): string {
  return JSON.stringify(plan);
}

/** A one-week plan whose only target is a `goal` label (never re-resolved, REQ-F06-5). */
function goalOnlyPlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: '01JGZ0R6T9AAAAAAAAAAAAAAAA',
    schemaVersion: 1,
    createdAt: '2026-11-23T00:00:00.000Z',
    updatedAt: '2026-11-23T00:00:00.000Z',
    deletedAt: null,
    templateId: 'goal-only-v1',
    version: 1,
    inputHash: 'fnv1a32:00000000',
    weeks: [
      {
        weekNo: 1,
        phase: 'peak',
        startDate: '2026-11-23',
        plannedKm: 12,
        isRecovery: false,
        sessions: [
          {
            id: '01JGZ0R6T90000000000000001',
            weekNo: 1,
            day: 'sat',
            date: '2026-11-28',
            slot: 'quality',
            kind: 'quality',
            title: 'goal pace 12 km',
            plannedDistanceM: 12_000,
            targets: [{ label: 'goal', paceSecPerKm: 341 }],
            strengthTemplate: null,
            templateSessionId: 'q-goal',
          },
          {
            id: '01JGZ0R6T90000000000000002',
            weekNo: 1,
            day: 'mon',
            date: '2026-11-23',
            slot: 'strength',
            kind: 'strength',
            title: 'Strength A',
            plannedDistanceM: 0,
            targets: [],
            strengthTemplate: 'A',
            templateSessionId: null,
          },
        ],
      },
    ],
    ...overrides,
  };
}

/** A one-week plan whose quality session carries exactly `targets` (label failure cases). */
function planWithTargets(targets: readonly PlannedTarget[]): Plan {
  const base = goalOnlyPlan();
  const week = base.weeks[0];
  return {
    ...base,
    weeks: [
      {
        ...week,
        sessions: [{ ...week.sessions[0], targets: [...targets] }, week.sessions[1]],
      },
    ],
  };
}

describe('rebaselinePlan — past weeks are frozen history (REQ-F06-4, AC-F06-3)', () => {
  const plan = fixturePlan();
  const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);

  it('keeps every week with startDate <= now byte-identical', () => {
    const frozen = plan.weeks.filter((week) => week.startDate <= MID_PLAN_NOW);
    expect(frozen.map((week) => week.weekNo)).toEqual([1, 2, 3, 4]);

    for (const week of frozen) {
      const rebaselined = newPlan.weeks[week.weekNo - 1];
      expect(JSON.stringify(rebaselined)).toBe(JSON.stringify(week));
      expect(rebaselined).toEqual(week);
      expect(rebaselined.sessions.map((session) => session.id)).toEqual(
        week.sessions.map((session) => session.id),
      );
      expect(rebaselined.plannedKm).toBe(week.plannedKm);
      expect(rebaselined.isRecovery).toBe(week.isRecovery);
      expect(rebaselined.sessions.map((session) => session.targets)).toEqual(
        week.sessions.map((session) => session.targets),
      );
    }
  });

  it('reports no change for any frozen week', () => {
    expect(diff.changedWeeks.map((week) => week.weekNo)).toEqual([5, 6, 7, 8]);
    expect(diff.identical).toBe(false);
    expect(diff.changedWeeks.some((week) => week.weekNo <= 4)).toBe(false);
  });

  it('does not re-apply the recovery factor or any generator rule to a frozen week', () => {
    // Week 4 is a recovery week: its scaled distances and blended paces stay untouched.
    expect(plan.weeks[3].isRecovery).toBe(true);
    expect(newPlan.weeks[3]).toEqual(plan.weeks[3]);
  });

  it('freezes the week whose startDate equals now, and the week before it', () => {
    for (const [now, changed] of [
      ['2026-12-14', [5, 6, 7, 8]],
      ['2026-12-15', [5, 6, 7, 8]],
      ['2026-12-13', [4, 5, 6, 7, 8]],
    ] as ReadonlyArray<readonly [string, readonly number[]]>) {
      const result = rebaselinePlan(plan, IMPROVED_VDOT, now);
      expect(
        result.diff.changedWeeks.map((week) => week.weekNo),
        now,
      ).toEqual(changed);
      for (const week of result.newPlan.weeks) {
        const original = plan.weeks[week.weekNo - 1];
        if (week.startDate <= now) {
          expect(week, `week ${week.weekNo} at ${now}`).toEqual(original);
        }
      }
    }
  });

  it('changes nothing at all when now is the last week', () => {
    const result = rebaselinePlan(plan, IMPROVED_VDOT, '2027-01-17');

    expect(result.diff.identical).toBe(true);
    expect(result.diff.changedWeeks).toEqual([]);
    expect(result.newPlan.weeks).toEqual(plan.weeks);
    expect(result.newPlan.version).toBe(plan.version + 1);
    expect(result.newPlan.updatedAt).toBe('2027-01-17T00:00:00.000Z');
  });
});

describe('rebaselinePlan — future weeks re-resolve from the new VDOT (REQ-F06-5, AC-F06-4)', () => {
  const plan = fixturePlan();
  const paces = trainingPaces(IMPROVED_VDOT);
  const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);

  it('resolves every VDOT-derived target to trainingPaces(newVdot) plus its offset', () => {
    // A re-baseline before the first week makes every week future, so all six tokens appear.
    const allFuture = rebaselinePlan(plan, IMPROVED_VDOT, '2026-11-01').newPlan;
    let resolved = 0;
    const bases = new Set<PaceBase>();

    for (const week of allFuture.weeks) {
      for (const session of week.sessions) {
        for (const target of session.targets) {
          const expected = expectedPace(target.label, paces);
          if (expected === null) {
            continue;
          }
          const token = parsePaceToken(target.label);
          if (token === null) {
            throw new Error(`label did not parse: ${target.label}`);
          }
          bases.add(token.base);
          resolved += 1;
          expect(target.paceSecPerKm, `week ${week.weekNo} ${target.label}`).toBe(expected);
        }
      }
    }

    expect(resolved).toBeGreaterThan(0);
    expect([...bases].sort()).toEqual([
      'easy_fast',
      'easy_slow',
      'interval',
      'marathon',
      'rep',
      'threshold',
    ]);
  });

  it('leaves the goal and current_race targets exactly as they were', () => {
    const rebaselinedPeak = newPlan.weeks[6];
    const goalSession = rebaselinedPeak.sessions.find((session) =>
      session.targets.some((target) => target.label === 'goal'),
    );
    expect(goalSession).toBeDefined();
    if (goalSession === undefined) {
      throw new Error('the peak week must carry a goal target');
    }
    const originalGoalSession = plan.weeks[6].sessions.find(
      (session) => session.id === goalSession.id,
    );
    expect(originalGoalSession).toBeDefined();
    if (originalGoalSession === undefined) {
      throw new Error('the original peak week must carry the same session');
    }
    expect(targetOf(goalSession, 'goal')).toEqual(targetOf(originalGoalSession, 'goal'));
    expect(targetOf(goalSession, 'goal').paceSecPerKm).toBe(GOAL_PACE);

    const raceSession = newPlan.weeks[7].sessions.find((session) =>
      session.targets.some((target) => target.label === 'current_race'),
    );
    expect(raceSession).toBeDefined();
    const originalRaceSession = plan.weeks[7].sessions.find(
      (session) => session.id === raceSession?.id,
    );
    expect(raceSession?.targets).toEqual(originalRaceSession?.targets);
  });

  it('moves only paces: no distance, kind, title, date, day, slot, plannedKm or phase', () => {
    expect(newPlan.weeks.map((week) => withoutTargets(week))).toEqual(
      plan.weeks.map((week) => withoutTargets(week)),
    );
    expect(newPlan.weeks).toHaveLength(plan.weeks.length);
    expect(newPlan.weeks.map((week) => week.weekNo)).toEqual(plan.weeks.map((week) => week.weekNo));
  });

  it('reports the targets field only, never another changed field', () => {
    for (const week of diff.changedWeeks) {
      expect(week.changedFields, `week ${week.weekNo}`).toEqual([]);
      for (const session of week.sessions) {
        expect(session.change).toBe('changed');
        expect(session.changedFields).toEqual(['targets']);
      }
    }
  });

  it('leaves strength sessions and every session without targets alone', () => {
    const strengthSessions = newPlan.weeks.flatMap((week) =>
      week.sessions.filter((session) => session.slot === 'strength'),
    );
    expect(strengthSessions.length).toBe(plan.weeks.length);
    for (const session of strengthSessions) {
      expect(session.targets).toEqual([]);
    }
    expect(
      diff.changedWeeks.flatMap((week) =>
        week.sessions.filter((session) => session.after?.slot === 'strength'),
      ),
    ).toEqual([]);
  });

  it('makes the future faster when the VDOT improves and slower when it declines', () => {
    const improved = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW).newPlan;
    const declined = rebaselinePlan(plan, DECLINED_VDOT, MID_PLAN_NOW).newPlan;

    const before = targetOf(sessionById(plan.weeks[4], plan.weeks[4].sessions[0].id), 'easy_slow');
    const faster = targetOf(
      sessionById(improved.weeks[4], plan.weeks[4].sessions[0].id),
      'easy_slow',
    );
    const slower = targetOf(
      sessionById(declined.weeks[4], plan.weeks[4].sessions[0].id),
      'easy_slow',
    );

    const beforePace = before.paceSecPerKm;
    const fasterPace = faster.paceSecPerKm;
    const slowerPace = slower.paceSecPerKm;
    if (beforePace === null || fasterPace === null || slowerPace === null) {
      throw new Error('the fixture targets must carry a pace');
    }

    expect(fasterPace).toBeLessThan(beforePace);
    expect(slowerPace).toBeGreaterThan(beforePace);
  });

  it('does not re-blend per week: every future week uses newVdot itself', () => {
    // A re-blend would resolve week 5 slower than week 8; a flat re-baseline resolves the same
    // label identically in every future week that carries it.
    const easyPaces = new Set(
      newPlan.weeks
        .filter((week) => week.startDate > MID_PLAN_NOW)
        .flatMap((week) => week.sessions)
        .flatMap((session) => session.targets)
        .filter((target) => target.label === 'easy_slow')
        .map((target) => target.paceSecPerKm),
    );

    expect([...easyPaces]).toEqual([paces.easySlow]);
  });

  it('reports a future week with no target change as unchanged', () => {
    const result = rebaselinePlan(goalOnlyPlan(), IMPROVED_VDOT, '2026-11-01');

    expect(result.diff.identical).toBe(true);
    expect(result.diff.changedWeeks).toEqual([]);
    expect(result.newPlan.version).toBe(2);
    expect(result.newPlan.updatedAt).toBe('2026-11-01T00:00:00.000Z');
  });
});

describe('rebaselinePlan — the plan envelope (REQ-F06-8, AC-F06-5)', () => {
  const plan = fixturePlan();
  const { newPlan, diff } = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);

  it('keeps every provenance field verbatim and bumps only version and updatedAt', () => {
    expect(newPlan.id).toBe(plan.id);
    expect(newPlan.schemaVersion).toBe(plan.schemaVersion);
    expect(newPlan.createdAt).toBe(plan.createdAt);
    expect(newPlan.deletedAt).toBe(plan.deletedAt);
    expect(newPlan.templateId).toBe(plan.templateId);
    expect(newPlan.inputHash).toBe(plan.inputHash);
    expect(newPlan.version).toBe(plan.version + 1);
    expect(newPlan.updatedAt).toBe(`${MID_PLAN_NOW}T00:00:00.000Z`);
    expect(newPlan.createdAt).toBe(`${PLAN_NOW}T00:00:00.000Z`);
  });

  it('returns a plan that satisfies the shared schema with the same week count', () => {
    expect(planSchema.safeParse(newPlan).success).toBe(true);
    expect(newPlan.weeks).toHaveLength(plan.weeks.length);
    expect(newPlan.weeks.map((week) => week.weekNo)).toEqual(plan.weeks.map((week) => week.weekNo));
  });

  it('returns the diff of the input plan against the new plan', () => {
    expect(diff).toEqual(diffPlans(plan, newPlan));
  });

  it('never mutates the input plan', () => {
    const snapshot = byteSnapshot(plan);
    rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);
    expect(byteSnapshot(plan)).toBe(snapshot);
  });

  it('is deterministic for the same newVdot and now', () => {
    const first = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);
    const second = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);

    expect(JSON.stringify(second.newPlan)).toBe(JSON.stringify(first.newPlan));
    expect(JSON.stringify(second.diff)).toBe(JSON.stringify(first.diff));
  });

  it('is idempotent in paces, while version and updatedAt still move', () => {
    const once = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW).newPlan;
    const twice = rebaselinePlan(once, IMPROVED_VDOT, MID_PLAN_NOW).newPlan;

    expect(twice.weeks).toEqual(once.weeks);
    expect(twice.version).toBe(once.version + 1);
    expect(diffPlans(once, twice).identical).toBe(true);
  });

  it('increments a large version by one and refuses an unsafe increment', () => {
    const nearCeiling = rebaselinePlan(
      goalOnlyPlan({ version: Number.MAX_SAFE_INTEGER - 1 }),
      IMPROVED_VDOT,
      '2026-11-01',
    );
    expect(nearCeiling.newPlan.version).toBe(Number.MAX_SAFE_INTEGER);

    expect(() =>
      rebaselinePlan(
        goalOnlyPlan({ version: Number.MAX_SAFE_INTEGER }),
        IMPROVED_VDOT,
        '2026-11-01',
      ),
    ).toThrow(RangeError);
    expect(() =>
      rebaselinePlan(
        goalOnlyPlan({ version: Number.MAX_SAFE_INTEGER }),
        IMPROVED_VDOT,
        '2026-11-01',
      ),
    ).toThrow(/plan\.version/u);
  });
});

describe('rebaselinePlan — before and after the whole plan (AC-F06-6)', () => {
  const plan = fixturePlan();

  it('re-paces every week when now is before the first week', () => {
    const result = rebaselinePlan(plan, IMPROVED_VDOT, '2026-11-22');

    expect(result.diff.changedWeeks.map((week) => week.weekNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(result.newPlan.weeks).toHaveLength(WEEK_START_DATES.length);
  });

  it('re-paces every week when now is one day before the plan start', () => {
    const result = rebaselinePlan(plan, IMPROVED_VDOT, '2026-11-16');
    expect(result.diff.changedWeeks).toHaveLength(WEEK_START_DATES.length);
  });

  it('changes no week when now is past the last week but still bumps the envelope', () => {
    const after = rebaselinePlan(plan, IMPROVED_VDOT, '2027-02-01');

    expect(after.diff.identical).toBe(true);
    expect(after.newPlan.weeks).toEqual(plan.weeks);
    expect(after.newPlan.version).toBe(plan.version + 1);
    expect(after.newPlan.updatedAt).not.toBe(plan.updatedAt);
  });
});

describe('rebaselinePlan — labels (REQ-F06-7, AC-F06-7)', () => {
  const plan = fixturePlan();

  it('emits every generatePlan label as a parseable pace token', () => {
    const labels = plan.weeks
      .flatMap((week) => week.sessions)
      .flatMap((session) => session.targets)
      .map((target) => target.label);

    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(parsePaceToken(label), label).not.toBeNull();
    }
  });

  it('carries the source token including its offset', () => {
    const labels = new Set(
      plan.weeks
        .flatMap((week) => week.sessions)
        .flatMap((session) => session.targets)
        .map((target) => target.label),
    );

    expect([...labels].sort()).toEqual([
      'current_race',
      'easy_fast',
      'easy_slow',
      'goal',
      'interval-5s',
      'marathon',
      'marathon-10s',
      'rep+20s',
      'threshold+5s',
    ]);
  });

  it('round-trips every label through a re-baseline without touching the label itself', () => {
    const { newPlan } = rebaselinePlan(plan, IMPROVED_VDOT, '2026-11-01');

    for (const week of newPlan.weeks) {
      const original = plan.weeks[week.weekNo - 1];
      for (const session of week.sessions) {
        const originalSession = sessionById(original, session.id);
        expect(session.targets.map((target) => target.label)).toEqual(
          originalSession.targets.map((target) => target.label),
        );
      }
    }
  });

  it('rejects an unparseable label in a future week, naming the label', () => {
    const edited = planWithTargets([{ label: 'threshold+', paceSecPerKm: 400 }]);

    expect(() => rebaselinePlan(edited, IMPROVED_VDOT, '2026-11-01')).toThrow(RangeError);
    expect(() => rebaselinePlan(edited, IMPROVED_VDOT, '2026-11-01')).toThrow(/threshold\+/u);
  });

  it('treats a script payload label as data and rejects it', () => {
    const edited = planWithTargets([{ label: '<script>alert(1)</script>', paceSecPerKm: 400 }]);

    let caught: unknown;
    try {
      rebaselinePlan(edited, IMPROVED_VDOT, '2026-11-01');
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    // The label is echoed as plain data inside the message, never rendered as markup.
    expect((caught as Error).message).toContain('Expected a future week');
    expect((caught as Error).message).toContain('<script>alert(1)</script>');
  });

  it('never reads the label of a frozen week', () => {
    const edited = fixturePlan();
    edited.weeks[0].sessions[0] = {
      ...edited.weeks[0].sessions[0],
      targets: [{ label: 'not-a-token', paceSecPerKm: 400 }],
    };

    const result = rebaselinePlan(edited, IMPROVED_VDOT, MID_PLAN_NOW);

    expect(result.diff.identical).toBe(false);
    expect(result.newPlan.weeks[0]).toEqual(edited.weeks[0]);
    expect(result.diff.changedWeeks.map((week) => week.weekNo)).toEqual([5, 6, 7, 8]);
  });
});

describe('rebaselinePlan — fail-closed inputs (REQ-F06-9, AC-F06-8)', () => {
  const plan = fixturePlan();

  const invalidPlans: ReadonlyArray<readonly [string, unknown]> = [
    ['null', null],
    ['undefined', undefined],
    ['a string', 'plan'],
    ['an array', []],
    ['a symbol', Symbol('plan')],
    ['an empty object', {}],
    ['a plan without weeks', { ...goalOnlyPlan(), weeks: undefined }],
    ['a plan with an empty weeks array', { ...goalOnlyPlan(), weeks: [] }],
    [
      'a plan with an invalid week startDate',
      {
        ...goalOnlyPlan(),
        weeks: [{ ...goalOnlyPlan().weeks[0], startDate: '2026-13-01' }],
      },
    ],
    [
      'a plan with a week without sessions',
      { ...goalOnlyPlan(), weeks: [{ ...goalOnlyPlan().weeks[0], sessions: [] }] },
    ],
    ['a plan with an empty target label', planWithTargets([{ label: '', paceSecPerKm: 341 }])],
    [
      'a plan with a pace outside the schema bounds',
      planWithTargets([{ label: 'goal', paceSecPerKm: 3_601 }]),
    ],
    ['a plan with a version below one', { ...goalOnlyPlan(), version: 0 }],
    ['a plan with an unknown field', { ...goalOnlyPlan(), extra: true }],
  ];

  it.each(invalidPlans)('rejects %s with a RangeError naming the plan', (_label, value) => {
    expect(() => rebaselinePlan(value as Plan, IMPROVED_VDOT, MID_PLAN_NOW)).toThrow(RangeError);

    let caught: unknown;
    try {
      rebaselinePlan(value as Plan, IMPROVED_VDOT, MID_PLAN_NOW);
    } catch (error: unknown) {
      caught = error;
    }
    expect(caught).not.toBeInstanceOf(TypeError);
    expect((caught as Error).message).toContain('Expected plan');
  });

  const invalidVdots: ReadonlyArray<readonly [string, unknown]> = [
    ['zero', 0],
    ['a negative number', -1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['a string', '32'],
    ['null', null],
    ['undefined', undefined],
    ['a boolean', true],
    ['a symbol', Symbol('32')],
  ];

  it.each(invalidVdots)('rejects newVdot that is %s with a RangeError', (_label, value) => {
    let caught: unknown;
    try {
      rebaselinePlan(plan, value as number, MID_PLAN_NOW);
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    expect(caught).not.toBeInstanceOf(TypeError);
    expect((caught as Error).message).toContain('Expected newVdot');
  });

  const invalidDates: ReadonlyArray<readonly [string, unknown]> = [
    ['an empty string', ''],
    ['a short date', '2026-2-3'],
    ['an impossible day', '2026-02-30'],
    ['an impossible month', '2026-13-01'],
    ['a trailing time', '2026-11-23T00:00:00.000Z'],
    ['a number', 42],
    ['null', null],
    ['undefined', undefined],
    ['a symbol', Symbol('now')],
  ];

  it.each(invalidDates)('rejects now that is %s with a RangeError', (_label, value) => {
    let caught: unknown;
    try {
      rebaselinePlan(plan, IMPROVED_VDOT, value as string);
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    expect(caught).not.toBeInstanceOf(TypeError);
    expect((caught as Error).message).toContain('Expected now to be a local calendar date');
  });

  it('propagates a trainingPaces RangeError untouched (no clamp)', () => {
    let caught: unknown;
    try {
      rebaselinePlan(plan, 1e300, '2026-11-01');
    } catch (error: unknown) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(RangeError);
    // The model's own message, not the planner's wrapper.
    expect((caught as Error).message).toContain('Expected a whole-second pace');
  });

  it('never mutates the plan when an argument is rejected', () => {
    const snapshot = byteSnapshot(plan);
    expect(() => rebaselinePlan(plan, Number.NaN, MID_PLAN_NOW)).toThrow(RangeError);
    expect(byteSnapshot(plan)).toBe(snapshot);
  });
});

describe('rebaselinePlan — adversarial and property checks', () => {
  const plan = fixturePlan();

  it('leaves the past frozen and moves only VDOT-derived paces for many now/vdot pairs', () => {
    // A deterministic sweep (no entropy): every week boundary and a spread of VDOT values.
    const nowValues = [
      '2026-11-01',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
      '2027-01-04',
      '2027-01-11',
      '2027-01-17',
      '2027-03-01',
    ];
    const vdotValues = [24, 27.5, 29.72, 31, 32, 37.9, 45];

    for (const now of nowValues) {
      for (const vdot of vdotValues) {
        const { newPlan, diff: resultDiff } = rebaselinePlan(plan, vdot, now);
        const paces = trainingPaces(vdot);

        expect(newPlan.weeks).toHaveLength(plan.weeks.length);
        expect(newPlan.weeks.map((week) => withoutTargets(week))).toEqual(
          plan.weeks.map((week) => withoutTargets(week)),
        );

        for (const week of newPlan.weeks) {
          const original = plan.weeks[week.weekNo - 1];
          if (week.startDate <= now) {
            expect(week, `${now} ${vdot} week ${week.weekNo}`).toEqual(original);
            continue;
          }
          for (const session of week.sessions) {
            const originalSession = sessionById(original, session.id);
            expect(session.targets.map((target) => target.label)).toEqual(
              originalSession.targets.map((target) => target.label),
            );
            session.targets.forEach((target, index) => {
              const expected = expectedPace(target.label, paces);
              if (expected === null) {
                expect(target.paceSecPerKm).toBe(originalSession.targets[index].paceSecPerKm);
              } else {
                expect(target.paceSecPerKm).toBe(expected);
              }
            });
          }
        }

        const frozenChanged = resultDiff.changedWeeks.filter(
          (week) => (plan.weeks[week.weekNo - 1]?.startDate ?? '') <= now,
        );
        expect(frozenChanged).toEqual([]);
      }
    }
  });

  it('is TZ- and clock-independent: the same arguments give the same bytes', () => {
    const first = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);
    const second = rebaselinePlan(plan, IMPROVED_VDOT, MID_PLAN_NOW);

    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(first.newPlan.updatedAt).toBe(`${MID_PLAN_NOW}T00:00:00.000Z`);
  });
});
