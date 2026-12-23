import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  Activity,
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  PainEntry,
  PlanWeek,
  RunReview,
  StrengthReview,
} from '@coach/shared';

import { computeReadiness, loadRatio } from './readiness';
import type { EvaluateContext, PastAdvice } from './types';

const NOW = '2026-12-14T08:00:00.000Z';
const TODAY = '2026-12-14';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const sid = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;

const PROFILE: FitnessProfile = {
  ...ENV,
  id: sid(90),
  results: [],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['sat'],
  experienceMonths: 24,
  injuryHistory: 'none',
};
const GOAL: Goal = {
  ...ENV,
  id: sid(91),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-03-01',
};
const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};
const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
};

function run(n: number, localDate: string, distanceM = 10_000): Activity {
  return {
    ...ENV,
    id: sid(n),
    source: 'manual',
    startTime: `${localDate}T06:00:00.000Z`,
    localDate,
    distanceM,
    movingTimeS: 3000,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
  };
}

function runReview(n: number, sessionDate: string, overrides: Partial<RunReview> = {}): RunReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    activityId: null,
    sessionDate,
    reviewedAt: `${sessionDate}T20:00:00.000Z`,
    lateByHours: 0,
    feltStrength: 4,
    rpe: 5,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  };
}

function strengthReview(
  n: number,
  date: string,
  overrides: Partial<StrengthReview> = {},
): StrengthReview {
  return {
    ...ENV,
    id: sid(n),
    plannedSessionId: null,
    date,
    template: 'A',
    exercises: [],
    strengthFeel: 4,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: `${date}T18:00:00.000Z`,
    lateByHours: 0,
    ...overrides,
  };
}

function followUp(n: number, date: string, legSoreness: 0 | 1 | 2 | 3): NextDayFollowUp {
  return { ...ENV, id: sid(n), strengthReviewId: sid(70), date, legSoreness };
}

function painEntry(severity: number, area: PainEntry['area'] = 'calf'): PainEntry {
  return { area, side: 'left', severity, effect: 'none' };
}

function planWeek(
  weekNo: number,
  phase: PlanWeek['phase'],
  startDate: string,
  sessions: Array<{
    id: string;
    date: string;
    slot: 'quality' | 'long' | 'strength';
    kind: string;
  }>,
): PlanWeek {
  return {
    weekNo,
    phase,
    startDate,
    plannedKm: 20,
    isRecovery: false,
    sessions: sessions.map((session) => ({
      id: session.id,
      weekNo,
      day: 'tue' as const,
      date: session.date,
      slot: session.slot,
      kind: session.kind,
      title: session.kind,
      plannedDistanceM: 8000,
      targets: [],
      strengthTemplate: session.slot === 'strength' ? ('A' as const) : null,
      templateSessionId: null,
    })),
  };
}

interface Parts {
  weeks?: PlanWeek[];
  activities?: Activity[];
  runReviews?: RunReview[];
  strengthReviews?: StrengthReview[];
  followUps?: NextDayFollowUp[];
  recentAdvice?: PastAdvice[];
  now?: string;
}

function makeContext(parts: Parts = {}): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: {
      ...ENV,
      id: sid(92),
      templateId: 't',
      version: 1,
      inputHash: 'h',
      weeks: parts.weeks ?? [planWeek(1, 'build', '2026-12-14', [])],
    },
    activities: parts.activities ?? [],
    strength: {
      sessions: [],
      reviews: parts.strengthReviews ?? [],
      followUps: parts.followUps ?? [],
    },
    runReviews: parts.runReviews ?? [],
    ...(parts.recentAdvice === undefined ? {} : { recentAdvice: parts.recentAdvice }),
    now: parts.now ?? NOW,
  };
}

describe('computeReadiness (Review §6.1)', () => {
  it('is green with no reasons when nothing is flagged', () => {
    const context = makeContext({ runReviews: [runReview(1, '2026-12-13')] });
    expect(computeReadiness(context)).toEqual({ status: 'green', reasons: [] });
    expect(computeReadiness(makeContext())).toEqual({ status: 'green', reasons: [] });
  });

  it('is red on a derived pain review of the last 7 days and on the 7-day boundary', () => {
    const recent = makeContext({
      runReviews: [
        runReview(1, '2026-12-13', { painLabel: 'pain', painLevel: 'pain', pain: [painEntry(5)] }),
      ],
    });
    const result = computeReadiness(recent);
    expect(result.status).toBe('red');
    expect(result.reasons.map((reason) => reason.code)).toEqual(['pain_recent']);

    const strengthPain = makeContext({
      strengthReviews: [
        strengthReview(2, '2026-12-14', {
          painLabel: 'pain',
          painLevel: 'pain',
          pain: [painEntry(4)],
        }),
      ],
    });
    expect(computeReadiness(strengthPain).status).toBe('red');

    const boundary = makeContext({
      runReviews: [
        runReview(1, '2026-12-07', { painLabel: 'pain', painLevel: 'pain', pain: [painEntry(5)] }),
      ],
    });
    expect(computeReadiness(boundary).status).toBe('red');

    const stale = makeContext({
      runReviews: [
        runReview(1, '2026-12-06', { painLabel: 'pain', painLevel: 'pain', pain: [painEntry(5)] }),
      ],
    });
    expect(computeReadiness(stale)).toEqual({ status: 'green', reasons: [] });
  });

  it('is red on low feel with RPE 2 above expected in 2 of the last 3 runs', () => {
    const weeks = [planWeek(1, 'build', '2026-12-07', [])];
    const context = makeContext({
      weeks,
      runReviews: [
        // unmatched runs use the default expected RPE of 6 -> rpe 8 is the boundary.
        runReview(1, '2026-12-09', { feltStrength: 2, rpe: 7 }),
        runReview(2, '2026-12-11', { feltStrength: 1, rpe: 8 }),
        runReview(3, '2026-12-13', { feltStrength: 2, rpe: 8 }),
      ],
    });
    const result = computeReadiness(context);
    expect(result.status).toBe('red');
    expect(result.reasons.map((reason) => reason.code)).toEqual(['low_feel_high_rpe']);

    const onlyOne = makeContext({
      runReviews: [
        runReview(1, '2026-12-09', { feltStrength: 2, rpe: 8 }),
        runReview(2, '2026-12-11', { feltStrength: 4, rpe: 7 }),
        runReview(3, '2026-12-12', { feltStrength: 4, rpe: 7 }),
      ],
    });
    const onlyOneResult = computeReadiness(onlyOne);
    expect(onlyOneResult.status).not.toBe('red');
    expect(onlyOneResult.reasons.map((reason) => reason.code)).toEqual([]);
  });

  it('reads the expected RPE from the matched planned session kind', () => {
    const weeks = [
      planWeek(1, 'build', '2026-12-07', [
        { id: sid(20), date: '2026-12-08', slot: 'quality', kind: 'quality' },
        { id: sid(21), date: '2026-12-13', slot: 'long', kind: 'long' },
      ]),
    ];
    const context = makeContext({
      weeks,
      runReviews: [
        runReview(1, '2026-12-08', { plannedSessionId: sid(20), feltStrength: 2, rpe: 10 }),
        runReview(2, '2026-12-13', { plannedSessionId: sid(21), feltStrength: 2, rpe: 9 }),
      ],
    });
    expect(computeReadiness(context).status).toBe('red');
  });

  it('is red on soreness 3 on two consecutive follow-ups only', () => {
    const red = makeContext({
      followUps: [followUp(1, '2026-12-12', 3), followUp(2, '2026-12-13', 3)],
    });
    expect(computeReadiness(red).reasons.map((reason) => reason.code)).toEqual(['soreness_high']);
    expect(computeReadiness(red).status).toBe('red');

    const amber = makeContext({
      followUps: [
        followUp(1, '2026-12-11', 3),
        followUp(2, '2026-12-12', 2),
        followUp(3, '2026-12-13', 2),
      ],
    });
    expect(computeReadiness(amber).status).toBe('amber');
    expect(computeReadiness(amber).reasons.map((reason) => reason.code)).toEqual([
      'soreness_after_strength',
    ]);
  });

  it('lets red arms win over amber arms and keeps a fixed reason order', () => {
    const context = makeContext({
      runReviews: [
        runReview(1, '2026-12-12', {
          painLabel: 'niggle',
          painLevel: 'niggle',
          pain: [painEntry(2)],
          feltStrength: 1,
          rpe: 9,
        }),
        runReview(2, '2026-12-13', {
          painLabel: 'pain',
          painLevel: 'pain',
          pain: [painEntry(6)],
          feltStrength: 1,
          rpe: 9,
        }),
      ],
      strengthReviews: [strengthReview(3, '2026-12-13', { strengthFeel: 1 })],
    });
    const result = computeReadiness(context);
    expect(result.status).toBe('red');
    expect(result.reasons.map((reason) => reason.code)).toEqual([
      'pain_recent',
      'low_feel_high_rpe',
    ]);
    expect(computeReadiness(context)).toEqual(result);
  });

  it('is amber on a niggle of the last 7 days and on low feel in the last 2 reviews', () => {
    const niggle = makeContext({
      runReviews: [
        runReview(1, '2026-12-10', {
          painLabel: 'niggle',
          painLevel: 'niggle',
          pain: [painEntry(2)],
        }),
      ],
    });
    const niggleResult = computeReadiness(niggle);
    expect(niggleResult.status).toBe('amber');
    expect(niggleResult.reasons[0].code).toBe('niggle_recent');

    const staleNiggle = makeContext({
      runReviews: [
        runReview(1, '2026-12-01', {
          painLabel: 'niggle',
          painLevel: 'niggle',
          pain: [painEntry(2)],
        }),
      ],
    });
    expect(computeReadiness(staleNiggle)).toEqual({ status: 'green', reasons: [] });

    const lowFeel = makeContext({
      runReviews: [runReview(1, '2026-12-10', { feltStrength: 4 })],
      strengthReviews: [strengthReview(2, '2026-12-13', { strengthFeel: 2 })],
    });
    const lowFeelResult = computeReadiness(lowFeel);
    expect(lowFeelResult.status).toBe('amber');
    expect(lowFeelResult.reasons.map((reason) => reason.code)).toEqual(['low_feel_recent']);

    const olderLowFeel = makeContext({
      runReviews: [runReview(1, '2026-12-05', { feltStrength: 2 })],
      strengthReviews: [
        strengthReview(2, '2026-12-12', { strengthFeel: 4 }),
        strengthReview(3, '2026-12-13', { strengthFeel: 5 }),
      ],
    });
    expect(computeReadiness(olderLowFeel)).toEqual({ status: 'green', reasons: [] });
  });

  it('is amber when the 7-day load is above 1.3x the 28-day weekly average, and never on zero chronic load', () => {
    const chronic = [
      run(1, '2026-11-12', 10_000),
      run(2, '2026-11-19', 10_000),
      run(3, '2026-11-26', 10_000),
      run(4, '2026-12-03', 10_000),
    ];
    const amber = makeContext({ activities: [...chronic, run(5, '2026-12-10', 15_000)] });
    expect(loadRatio(amber, TODAY)).toBeCloseTo(1.5, 10);
    const amberResult = computeReadiness(amber);
    expect(amberResult.status).toBe('amber');
    expect(amberResult.reasons.map((reason) => reason.code)).toEqual(['load_ratio_high']);

    const atLine = makeContext({ activities: [...chronic, run(5, '2026-12-10', 13_000)] });
    expect(computeReadiness(atLine)).toEqual({ status: 'green', reasons: [] });

    const noChronic = makeContext({ activities: [run(5, '2026-12-13', 40_000)] });
    expect(loadRatio(noChronic, TODAY)).toBeNull();
    expect(computeReadiness(noChronic)).toEqual({ status: 'green', reasons: [] });
  });

  it('is amber on an empty tank after an easy run only', () => {
    const easy = makeContext({ runReviews: [runReview(1, '2026-12-12', { tank: 'empty' })] });
    const easyResult = computeReadiness(easy);
    expect(easyResult.status).toBe('amber');
    expect(easyResult.reasons.map((reason) => reason.code)).toEqual(['empty_tank_easy_run']);

    const quality = makeContext({
      weeks: [
        planWeek(1, 'build', '2026-12-07', [
          { id: sid(30), date: '2026-12-12', slot: 'quality', kind: 'quality' },
        ]),
      ],
      runReviews: [runReview(1, '2026-12-12', { plannedSessionId: sid(30), tank: 'empty' })],
    });
    expect(computeReadiness(quality)).toEqual({ status: 'green', reasons: [] });

    const stale = makeContext({ runReviews: [runReview(1, '2026-12-01', { tank: 'empty' })] });
    expect(computeReadiness(stale)).toEqual({ status: 'green', reasons: [] });
  });

  it('is deterministic on unsorted input with duplicate dates and never mutates the context', () => {
    const unsorted = makeContext({
      runReviews: [
        runReview(5, '2026-12-13', { feltStrength: 2 }),
        runReview(3, '2026-12-11', { feltStrength: 4 }),
        runReview(4, '2026-12-12', { feltStrength: 4 }),
      ],
      strengthReviews: [strengthReview(2, '2026-12-11', { strengthFeel: 3 })],
    });
    const before = JSON.stringify(unsorted);
    const first = computeReadiness(unsorted);
    expect(computeReadiness(unsorted)).toEqual(first);
    expect(JSON.stringify(unsorted)).toBe(before);
    expect(first.status).toBe('amber');
  });

  it('fails closed on a malformed now', () => {
    expect(() => computeReadiness(makeContext({ now: '2026-12-14' }))).toThrow(RangeError);
  });
});
