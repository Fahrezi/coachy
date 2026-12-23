import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { FitnessProfile, Goal, RunResult } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R14 } from './r14-stale-fitness';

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

function baseline(date: string, confidence: BaselineVdot['confidence'] = 'measured'): BaselineVdot {
  return {
    vdot: 45,
    confidence,
    result: { distance_m: 5000, time_s: 1200, date, allOut: true },
  };
}

function makeContext(base: BaselineVdot, results: RunResult[] = []): EvaluateContext {
  return {
    profile: { ...PROFILE, results },
    goal: GOAL,
    fitness: { baseline: base, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks: [] },
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('R14 stale_fitness', () => {
  it('triggers an info time-trial prompt when the baseline is older than 8 weeks', () => {
    const context = makeContext(baseline('2026-10-18'));
    const before = JSON.stringify(context);
    const result = R14.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('info');
    expect(result.advice[0].message).toContain('time trial');
    expect(result.advice[0].why).toBe(R14.why);
    expect(result.adjustments).toEqual([]);
    expect(R14.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger for a fresh measured baseline or exactly 56 days old', () => {
    const fresh = makeContext(baseline('2026-12-01'), [
      { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
    ]);
    expect(R14.evaluate(fresh, null)).toEqual({ advice: [], adjustments: [] });

    const boundary = makeContext(baseline('2026-10-19'));
    expect(R14.evaluate(boundary, null)).toEqual({ advice: [], adjustments: [] });
  });

  it('triggers on confidence stale and ignores future-dated results', () => {
    const stale = makeContext(baseline('2026-12-10', 'stale'));
    expect(R14.evaluate(stale, null).advice).toHaveLength(1);

    const future = makeContext(baseline('2026-10-18'), [
      { distance_m: 5000, time_s: 1200, date: '2026-12-20', allOut: false },
    ]);
    expect(R14.evaluate(future, null).advice).toHaveLength(1);
  });
});
