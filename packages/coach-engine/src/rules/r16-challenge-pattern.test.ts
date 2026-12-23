import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { ChallengeId, FitnessProfile, Goal, RunReview } from '@coach/shared';

import type { EvaluateContext, PastAdvice } from '../types';
import { R16 } from './r16-challenge-pattern';

const NOW = '2026-12-14T08:00:00.000Z';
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

function review(n: number, sessionDate: string, challenges: ChallengeId[]): RunReview {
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
    challenges,
  };
}

function makeContext(runReviews: RunReview[], recentAdvice?: PastAdvice[]): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks: [] },
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews,
    ...(recentAdvice === undefined ? {} : { recentAdvice }),
    now: NOW,
  };
}

/** Six run reviews; the first `count` carry `challenge`. */
function sixRuns(challenge: ChallengeId, count: number): RunReview[] {
  return [1, 2, 3, 4, 5, 6].map((index) =>
    review(index, `2026-12-0${index + 1}`, index <= count ? [challenge] : []),
  );
}

describe('R16 challenge_pattern', () => {
  it('gives the shared tip once when the same challenge fills 3 of the last 6 run reviews', () => {
    const context = makeContext(sixRuns('heat_humidity', 3));
    const before = JSON.stringify(context);
    const result = R16.evaluate(context, null);

    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].message).toContain('Heat or humidity');
    expect(result.advice[0].message).toContain('Run earlier, hydrate, and slow down on hot days');
    expect(result.advice[0].why).toBe(R16.why);
    expect(result.adjustments).toEqual([]);
    expect(R16.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger below the repeat count or outside the 6-review window', () => {
    expect(R16.evaluate(makeContext(sixRuns('heat_humidity', 2)), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    // three challenges in reviews 1-3, only the newest six count
    const older = [
      review(1, '2026-11-01', ['mental']),
      review(2, '2026-11-02', ['mental']),
      review(3, '2026-11-03', ['mental']),
      ...sixRuns('heat_humidity', 0),
    ];
    expect(R16.evaluate(makeContext(older), null)).toEqual({ advice: [], adjustments: [] });
    expect(R16.evaluate(makeContext([]), null)).toEqual({ advice: [], adjustments: [] });
  });

  it('gives no tip advice for the `other` challenge, whose shared tip is null', () => {
    expect(R16.evaluate(makeContext(sixRuns('other', 4)), null)).toEqual({
      advice: [],
      adjustments: [],
    });
  });

  it('honours the 14-day cooldown on the same challenge key only', () => {
    const runs = sixRuns('heat_humidity', 3);
    const inCooldown = makeContext(runs, [
      { ruleId: 'R16', date: '2026-12-01', key: 'heat_humidity' },
    ]);
    expect(R16.evaluate(inCooldown, null)).toEqual({ advice: [], adjustments: [] });

    const otherKey = makeContext(runs, [{ ruleId: 'R16', date: '2026-12-01', key: 'mental' }]);
    expect(R16.evaluate(otherKey, null).advice).toHaveLength(1);

    const otherRule = makeContext(runs, [
      { ruleId: 'R07', date: '2026-12-01', key: 'heat_humidity' },
    ]);
    expect(R16.evaluate(otherRule, null).advice).toHaveLength(1);

    const expired = makeContext(runs, [
      { ruleId: 'R16', date: '2026-11-29', key: 'heat_humidity' },
    ]);
    expect(R16.evaluate(expired, null).advice).toHaveLength(1);

    const onBoundary = makeContext(runs, [
      { ruleId: 'R16', date: '2026-11-30', key: 'heat_humidity' },
    ]);
    expect(R16.evaluate(onBoundary, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('is deterministic on unsorted reviews and counts each review once', () => {
    const unsorted = [
      review(5, '2026-12-06', ['traffic_crowd']),
      review(2, '2026-12-03', ['traffic_crowd']),
      review(1, '2026-12-02', ['traffic_crowd']),
      review(4, '2026-12-05', ['mental']),
      review(3, '2026-12-04', ['mental']),
      review(6, '2026-12-07', ['mental']),
    ];
    const first = R16.evaluate(makeContext(unsorted), null);
    expect(first.advice).toHaveLength(2);
    expect(R16.evaluate(makeContext(unsorted), null)).toEqual(first);
  });
});
