import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  PainEntry,
  PlanWeek,
  RunReview,
  StrengthReview,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R15 } from './r15-pain-escalation';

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

function entry(severity: number, area: PainEntry['area'] = 'calf'): PainEntry {
  return { area, side: 'left', severity, effect: 'none' };
}

function review(
  n: number,
  sessionDate: string,
  level: 'none' | 'niggle' | 'pain',
  pain: PainEntry[],
): RunReview {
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
    painLabel: level,
    pain,
    painLevel: level,
    challenges: [],
  };
}

function strengthReview(n: number, date: string, pain: PainEntry[]): StrengthReview {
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
    painLabel: 'pain',
    pain,
    painLevel: 'pain',
    reviewedAt: `${date}T18:00:00.000Z`,
    lateByHours: 0,
  };
}

function qualityWeek(): PlanWeek {
  return {
    weekNo: 2,
    phase: 'build',
    startDate: '2026-12-14',
    plannedKm: 30,
    isRecovery: false,
    sessions: [
      {
        id: sid(50),
        weekNo: 2,
        day: 'tue',
        date: '2026-12-15',
        slot: 'quality',
        kind: 'quality',
        title: 'Intervals',
        plannedDistanceM: 8000,
        targets: [],
        strengthTemplate: null,
        templateSessionId: null,
      },
    ],
  };
}

function easyWeek(): PlanWeek {
  return {
    weekNo: 2,
    phase: 'build',
    startDate: '2026-12-14',
    plannedKm: 30,
    isRecovery: false,
    sessions: [
      {
        id: sid(51),
        weekNo: 2,
        day: 'tue',
        date: '2026-12-15',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 16000,
        targets: [],
        strengthTemplate: null,
        templateSessionId: null,
      },
    ],
  };
}

function makeContext(
  runReviews: RunReview[] = [],
  strengthReviews: StrengthReview[] = [],
  weeks: PlanWeek[] = [qualityWeek()],
): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: { ...ENV, id: sid(92), templateId: 't', version: 1, inputHash: 'h', weeks },
    activities: [],
    strength: { sessions: [], reviews: strengthReviews, followUps: [] },
    runReviews,
    now: NOW,
  };
}

describe('R15 pain_escalation', () => {
  it('alerts on a derived pain review and swaps the next quality session for an easy run', () => {
    const context = makeContext([review(1, '2026-12-13', 'pain', [entry(5)])]);
    const before = JSON.stringify(context);
    const result = R15.evaluate(context, null);

    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('alert');
    expect(result.advice[0].message).toContain('professional');
    expect(result.advice[0].why).toBe(R15.why);
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('swap_quality_for_easy');
    expect(result.adjustments[0].ruleId).toBe('R15');
    expect(result.adjustments[0].targetSessionId).toBe(sid(50));
    expect(R15.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('warns only on a niggle repeated in the same area within 14 days', () => {
    const result = R15.evaluate(
      makeContext([
        review(1, '2026-12-05', 'niggle', [entry(2)]),
        review(2, '2026-12-12', 'niggle', [entry(2)]),
      ]),
      null,
    );
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].message).toContain('Calf');
    expect(result.adjustments).toEqual([]);
  });

  it('warns when severity rises across 3 consecutive reviews in the same area', () => {
    const result = R15.evaluate(
      makeContext([
        review(1, '2026-12-01', 'niggle', [entry(1)]),
        review(2, '2026-12-08', 'niggle', [entry(2)]),
        review(3, '2026-12-13', 'niggle', [entry(3)]),
      ]),
      null,
    );
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].message).toContain('worsened');
    expect(result.adjustments).toEqual([]);

    // a flat or falling severity series is not an escalation
    expect(
      R15.evaluate(
        makeContext([
          review(1, '2026-11-01', 'niggle', [entry(3)]),
          review(2, '2026-11-20', 'niggle', [entry(2)]),
          review(3, '2026-12-13', 'niggle', [entry(2)]),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('does not trigger without pain, a repeated area or a rising severity', () => {
    expect(R15.evaluate(makeContext(), null)).toEqual({ advice: [], adjustments: [] });
    expect(
      R15.evaluate(makeContext([review(1, '2026-12-13', 'niggle', [entry(2)])]), null),
    ).toEqual({ advice: [], adjustments: [] });
    // same area 15 days apart is outside the 14-day window
    expect(
      R15.evaluate(
        makeContext([
          review(1, '2026-11-20', 'niggle', [entry(2)]),
          review(2, '2026-12-12', 'niggle', [entry(2)]),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    // different areas never repeat each other
    expect(
      R15.evaluate(
        makeContext([
          review(1, '2026-12-10', 'niggle', [entry(2, 'calf')]),
          review(2, '2026-12-12', 'niggle', [entry(2, 'knee')]),
        ]),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('proposes reduce_volume when the next session is not quality and reads strength reviews too', () => {
    const result = R15.evaluate(
      makeContext([], [strengthReview(9, '2026-12-13', [entry(6, 'lower_back')])], [easyWeek()]),
      null,
    );
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('alert');
    expect(result.adjustments).toHaveLength(1);
    expect(result.adjustments[0].type).toBe('reduce_volume');
    expect(result.adjustments[0].params).toEqual({ pct: 10 });
    expect(result.adjustments[0].targetWeekNo).toBe(2);

    const noPlan = R15.evaluate(
      makeContext([review(1, '2026-12-13', 'pain', [entry(4)])], [], []),
      null,
    );
    expect(noPlan.adjustments[0].type).toBe('reduce_volume');
    expect(noPlan.adjustments[0].targetWeekNo).toBeNull();
  });
});
