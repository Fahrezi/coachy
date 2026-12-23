import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type {
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  Plan,
  PlannedSession,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R10 } from './r10-strength-conflict';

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

/**
 * A planned run session; `slot` stays `'quality'` and the `kind` decides the class, exactly
 * how the built-in template emits its easy/strides run (`{ slot: 'quality', kind: 'easy' }`).
 */
function plannedSession(n: number, date: string, kind: string): PlannedSession {
  return {
    id: sid(n),
    weekNo: 1,
    day: 'mon',
    date,
    slot: 'quality',
    kind,
    title: kind,
    plannedDistanceM: 8000,
    targets: [],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

function plan(date: string, kind = 'quality'): Plan {
  return {
    ...ENV,
    id: sid(92),
    templateId: 't',
    version: 1,
    inputHash: 'h',
    weeks: [
      {
        weekNo: 1,
        phase: 'build',
        startDate: '2026-12-14',
        plannedKm: 20,
        isRecovery: false,
        sessions: [plannedSession(1, date, kind)],
      },
    ],
  };
}

function strength(
  n: number,
  date: string,
  template: StrengthSession['template'],
  exerciseNames: string[] = [],
  plannedSessionId: string | null = null,
): StrengthSession {
  return {
    ...ENV,
    id: sid(n),
    date,
    template,
    plannedSessionId,
    exercises: exerciseNames.map((name, index) => ({
      exerciseId: name.toLowerCase().replace(/\s+/g, '_'),
      name,
      skipped: false,
      skipReason: null,
      sets: [
        {
          setNo: index + 1,
          plannedReps: 5,
          plannedWeightKg: 80,
          reps: 5,
          weightKg: 80,
          done: true,
        },
      ],
    })),
  };
}

/**
 * A strength review in the real stored shape: its `plannedSessionId` is the *planned*
 * strength session id the logged session also carries, never the logged session's own `id`.
 */
function reviewFor(
  session: StrengthSession,
  plannedSessionId: string | null = session.plannedSessionId,
): StrengthReview {
  return {
    ...ENV,
    id: sid(50),
    plannedSessionId,
    date: session.date,
    template: session.template,
    exercises: [],
    strengthFeel: 3,
    rpe: 7,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 0,
  };
}

function followUp(reviewId: string, legSoreness: NextDayFollowUp['legSoreness']): NextDayFollowUp {
  return {
    ...ENV,
    id: sid(51),
    strengthReviewId: reviewId,
    date: '2026-12-13',
    legSoreness,
  };
}

function makeContext(
  sessions: StrengthSession[],
  options: {
    qualityDate?: string;
    qualityKind?: string;
    reviews?: StrengthReview[];
    followUps?: NextDayFollowUp[];
  } = {},
): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: plan(options.qualityDate ?? '2026-12-14', options.qualityKind ?? 'quality'),
    activities: [],
    strength: {
      sessions,
      reviews: options.reviews ?? [],
      followUps: options.followUps ?? [],
    },
    runReviews: [],
    now: NOW,
  };
}

describe('R10 strength_conflict', () => {
  it('triggers a warn advice for heavy leg strength within 48 hours before a quality session', () => {
    const context = makeContext([strength(1, '2026-12-12', 'A')]);
    const before = JSON.stringify(context);
    const result = R10.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].severity).toBe('warn');
    expect(result.advice[0].plannedSessionId).toBe(sid(1));
    expect(result.advice[0].why).toBe(R10.why);
    expect(R10.evaluate(context, null)).toEqual(result);
    expect(JSON.stringify(context)).toBe(before);
  });

  it('does not trigger for light/upper-body strength, gaps over 48 hours or non-heavy work', () => {
    expect(R10.evaluate(makeContext([strength(1, '2026-12-12', 'C')]), null)).toEqual({
      advice: [],
      adjustments: [],
    });
    expect(
      R10.evaluate(
        makeContext([strength(1, '2026-12-11', 'A')], { qualityDate: '2026-12-14' }),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
    expect(
      R10.evaluate(
        makeContext([strength(1, '2026-12-12', 'B', ['Bench press', 'Row'])], {
          qualityDate: '2026-12-14',
        }),
        null,
      ),
    ).toEqual({ advice: [], adjustments: [] });
  });

  it('lets a next-day follow-up override the 48-hour assumption through the planned session id', () => {
    const plannedStrengthId = sid(30);
    const session = strength(1, '2026-12-12', 'A', [], plannedStrengthId);
    const review = reviewFor(session);
    expect(review.plannedSessionId).toBe(plannedStrengthId);

    const fresh = makeContext([session], {
      reviews: [review],
      followUps: [followUp(review.id, 1)],
    });
    expect(R10.evaluate(fresh, null)).toEqual({ advice: [], adjustments: [] });

    const sore = makeContext([session], {
      reviews: [review],
      followUps: [followUp(review.id, 2)],
    });
    const result = R10.evaluate(sore, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].message).toContain('soreness');

    const lowerBodyNamed = makeContext([strength(2, '2026-12-12', 'B', ['Back squat'])]);
    expect(R10.evaluate(lowerBodyNamed, null).advice).toHaveLength(1);
  });

  it('does not link a review whose plannedSessionId is the logged session id', () => {
    const plannedStrengthId = sid(30);
    const session = strength(1, '2026-12-12', 'A', [], plannedStrengthId);
    const wrongIdReview = reviewFor(session, session.id);
    const context = makeContext([session], {
      reviews: [wrongIdReview],
      followUps: [followUp(wrongIdReview.id, 1)],
    });

    const result = R10.evaluate(context, null);
    expect(result.advice).toHaveLength(1);
    expect(result.advice[0].message).toContain('48 hours');
    expect(result.advice[0].message).not.toContain('soreness');
  });

  it('does not treat a kind-easy planned session (slot quality) as the quality conflict target', () => {
    const context = makeContext([strength(1, '2026-12-12', 'A')], {
      qualityDate: '2026-12-14',
      qualityKind: 'easy',
    });
    expect(R10.evaluate(context, null)).toEqual({ advice: [], adjustments: [] });
  });
});
