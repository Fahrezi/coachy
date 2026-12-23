/**
 * Phase 08 F02 — synthetic fixtures for the R01–R14 acceptance suite (DR-95, DR-97,
 * DR-98, DR-100).
 *
 * Written from `docs/reports/phase-08/features/F02-rules-r01-r14.md` and the Phase 08
 * plan only — nothing is copied out of the rule implementation. Every record is
 * synthetic and deterministic: fixed dates around the injected `now`, fixed ULIDs, no
 * clock, no randomness, no network, no real health data.
 *
 * Calendar anchors (DR-97 item 2 — the written date of `now` is the local date):
 * - `NOW` = 2026-12-07 (Monday). `TODAY` is that written local date.
 * - `NOW_SATURDAY` = 2026-12-05 (Saturday) — used by R13 (Saturday quality run before
 *   a Sunday long session).
 * - Plan weeks are Monday-anchored: 11-02, 11-09, 11-16, 11-23, 11-30, 12-07, 12-14.
 *
 * Default profile carries `maxHr: 180` and `restingHr: 60`, so the DR-97 easy-HR ceiling
 * (`restingHr + 0.75 × (maxHr − restingHr)`) is exactly 150 bpm.
 */
import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Activity,
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  Plan,
  PlannedSession,
  PlanWeek,
  RunReview,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';

/** Monday 2026-12-07T08:00:00Z — the local date is 2026-12-07 (DR-97 item 2). */
export const NOW = '2026-12-07T08:00:00.000Z';

/** The written local date of `NOW`. */
export const TODAY = '2026-12-07';

/** Saturday 2026-12-05T20:00:00Z — the evening before a Sunday long session (R13). */
export const NOW_SATURDAY = '2026-12-05T20:00:00.000Z';

/** Shared envelope values for synthetic records. */
export const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-char Crockford ULID from a two-digit index (0–99). */
export function fid(index: number): string {
  const suffix = String(index)
    .padStart(2, '0')
    .split('')
    .map((digit) => ALPHABET[Number(digit)])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`;
}

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/** The weekday of a `YYYY-MM-DD` local date (fixture helper only — never in production). */
export function dayOf(date: string): PlannedSession['day'] {
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00.000Z`).getUTCDay()];
  return weekday ?? 'mon';
}

/** Deep clone for before/after comparisons. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Stable JSON used for byte-identical input/context checks. */
export function snapshotJson(value: unknown): string {
  return JSON.stringify(value);
}

/** Default training paces: easyFast 320 → R06 ceiling = 320 − 15 = 305 s/km. */
export const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};

/** Default baseline: measured, 22 days before `NOW` (inside the 8-week window, R14). */
export const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-11-15', allOut: true },
};

/** Default goal: marathon in 3:30:00 on 2027-02-01 (8 weeks after `NOW`). */
export const GOAL: Goal = {
  ...ENVELOPE,
  id: fid(92),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-02-01',
};

/** Default profile: maxHr 180 / restingHr 60 → easy-HR ceiling exactly 150 bpm (DR-97). */
export const PROFILE: FitnessProfile = {
  ...ENVELOPE,
  id: fid(91),
  results: [],
  longestRecentRunKm: 15,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['mon', 'wed'],
  experienceMonths: 24,
  injuryHistory: 'none',
  maxHr: 180,
  restingHr: 60,
  age: 40,
};

/** A profile override (fresh object per call). */
export function profileWith(overrides: Partial<FitnessProfile>): FitnessProfile {
  return { ...clone(PROFILE), ...overrides };
}

/** A profile with the named optional keys absent (not `undefined`-valued). */
export function profileWithout(keys: readonly (keyof FitnessProfile)[]): FitnessProfile {
  const copy: Record<string, unknown> = { ...clone(PROFILE) };
  for (const key of keys) {
    delete copy[key as string];
  }
  return copy as unknown as FitnessProfile;
}

/** One activity with sane defaults; `startTime` follows `localDate`. */
export function activity(
  index: number,
  localDate: string,
  distanceM: number,
  movingTimeS: number,
  overrides: Partial<Activity> = {},
): Activity {
  return {
    ...ENVELOPE,
    id: fid(index),
    source: 'manual',
    startTime: `${localDate}T07:00:00.000Z`,
    localDate,
    distanceM,
    movingTimeS,
    avgHr: 140,
    maxHr: 160,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  };
}

/**
 * One run with an exact pace: `movingTimeS = km × paceSecPerKm` (rounded to whole
 * seconds). 10 000 m at 316 s/km is exactly 3 160 s, so pace comparisons in the rule
 * fixtures are exact, never fractional.
 */
export function run(
  index: number,
  localDate: string,
  distanceM: number,
  paceSecPerKm: number,
  overrides: Partial<Activity> = {},
): Activity {
  const movingTimeS = Math.round((distanceM / 1000) * paceSecPerKm);
  return activity(index, localDate, distanceM, movingTimeS, overrides);
}

/** One planned session; `day` is derived from `date` unless overridden. */
export function planned(
  index: number,
  overrides: Partial<PlannedSession> & Pick<PlannedSession, 'weekNo' | 'date' | 'slot' | 'kind'>,
): PlannedSession {
  return {
    id: fid(index),
    day: dayOf(overrides.date),
    title: `${overrides.kind} session`,
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: overrides.slot === 'strength' ? 'A' : null,
    templateSessionId: null,
    ...overrides,
  };
}

/** One plan week (Monday-anchored `startDate`). */
export function planWeek(
  weekNo: number,
  startDate: string,
  plannedKm: number,
  sessions: PlannedSession[],
  options: { phase?: PlanWeek['phase']; isRecovery?: boolean } = {},
): PlanWeek {
  return {
    weekNo,
    phase: options.phase ?? 'build',
    startDate,
    plannedKm,
    isRecovery: options.isRecovery ?? false,
    sessions,
  };
}

/** A plan record around the given weeks. */
export function plan(weeks: PlanWeek[]): Plan {
  return {
    ...ENVELOPE,
    id: fid(90),
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'fnv1a32:00000000',
    weeks,
  };
}

/**
 * The default (empty) plan: one far-past week with one quality session on 2026-10-06.
 * No planned session sits in the last 7 days and there are fewer than four non-recovery
 * weeks, so no rule triggers on it.
 */
export function emptyPlan(): Plan {
  return plan([
    planWeek(
      1,
      '2026-10-05',
      20,
      [
        planned(1, {
          weekNo: 1,
          date: '2026-10-06',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
      ],
      { phase: 'base' },
    ),
  ]);
}

/** One run review; `feltStrength`/`rpe` default to a normal as-planned review. */
export function runReview(
  index: number,
  overrides: Partial<RunReview> & Pick<RunReview, 'sessionDate'>,
): RunReview {
  return {
    ...ENVELOPE,
    id: fid(index),
    plannedSessionId: null,
    activityId: null,
    reviewedAt: NOW,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  };
}

/** One logged set (completed) for a strength fixture. */
function strengthSet(
  setNo: number,
  weightKg: number,
  reps: number,
): StrengthReview['exercises'][number]['sets'][number] {
  return { setNo, plannedReps: reps, plannedWeightKg: weightKg, reps, weightKg, done: true };
}

function exercise(
  exerciseId: string,
  name: string,
  weightKg: number,
): StrengthSession['exercises'][number] {
  return {
    exerciseId,
    name,
    skipped: false,
    skipReason: null,
    sets: [strengthSet(1, weightKg, 5), strengthSet(2, weightKg, 5), strengthSet(3, weightKg, 5)],
  };
}

/** A heavy lower-body strength session: back squat + deadlift at 80-100 kg, 3×5 done. */
export function lowerBodySession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return {
    ...ENVELOPE,
    id: fid(index),
    date,
    template: 'A',
    plannedSessionId: null,
    exercises: [exercise('back_squat', 'Back squat', 80), exercise('deadlift', 'Deadlift', 100)],
    ...overrides,
  };
}

/** An upper-body-only strength session (no lower-body pattern: never a leg conflict). */
export function upperBodySession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return {
    ...ENVELOPE,
    id: fid(index),
    date,
    template: 'B',
    plannedSessionId: null,
    exercises: [exercise('bench_press', 'Bench press', 60), exercise('bent_row', 'Bent row', 50)],
    ...overrides,
  };
}

/** One strength review (valid cross-field: no pain entries, so `painLevel: 'none'`). */
export function strengthReview(
  index: number,
  overrides: Partial<StrengthReview> & Pick<StrengthReview, 'date'>,
): StrengthReview {
  return {
    ...ENVELOPE,
    id: fid(index),
    plannedSessionId: null,
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 0,
    ...overrides,
  };
}

/** One next-day follow-up (leg soreness 0–3). */
export function followUp(
  index: number,
  strengthReviewId: string,
  date: string,
  legSoreness: number,
  overrides: Partial<NextDayFollowUp> = {},
): NextDayFollowUp {
  return {
    ...ENVELOPE,
    id: fid(index),
    strengthReviewId,
    date,
    legSoreness,
    ...overrides,
  };
}

/** A fresh evaluation context per test; overrides replace whole fields, never share state. */
export function makeContext(overrides: Partial<EvaluateContext> = {}): EvaluateContext {
  return {
    profile: clone(PROFILE),
    goal: clone(GOAL),
    fitness: { baseline: clone(BASELINE), paces: clone(PACES) },
    plan: emptyPlan(),
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
    ...overrides,
  };
}

/** The Monday of the ISO week containing `date`. */
export function mondayOf(date: string): string {
  const time = Date.parse(`${date}T00:00:00.000Z`);
  const weekday = new Date(time).getUTCDay();
  const sinceMonday = (weekday + 6) % 7;
  return new Date(time - sinceMonday * 86_400_000).toISOString().slice(0, 10);
}

/** One matched run for `matchedRunContext`. */
export interface MatchedRunSpec {
  readonly localDate: string;
  /** 'easy' (default) or 'long'. */
  readonly kind?: 'easy' | 'long';
  readonly distanceM?: number;
  readonly paceSecPerKm?: number;
  readonly avgHr?: number;
  readonly maxHr?: number;
  readonly rpe?: number | null;
}

/**
 * A context of runs matched to planned sessions, one planned session per run date
 * (Monday-anchored weeks, session ids from `fid(1)` upward, activity ids from `fid(71)`).
 * Easy sessions are `slot: 'quality', kind: 'easy'` with the `easy_slow` (360 s/km) target —
 * exactly how the marathon template's easy/strides session is emitted; long sessions are
 * `slot: 'long', kind: 'long'`.
 */
export function matchedRunContext(
  runs: readonly MatchedRunSpec[],
  overrides: Partial<EvaluateContext> = {},
): EvaluateContext {
  const ordered = [...runs].sort((left, right) => left.localDate.localeCompare(right.localDate));
  const weekStarts = [...new Set(ordered.map((spec) => mondayOf(spec.localDate)))].sort();

  let counter = 0;
  const activities: Activity[] = [];
  const weeks: PlanWeek[] = weekStarts.map((startDate, weekIndex) => {
    const weekRuns = ordered.filter((spec) => mondayOf(spec.localDate) === startDate);
    const sessions: PlannedSession[] = [];
    let meters = 0;

    for (const spec of weekRuns) {
      counter += 1;
      const kind = spec.kind ?? 'easy';
      const distanceM = spec.distanceM ?? 8000;
      const paceSecPerKm = spec.paceSecPerKm ?? 360;
      const session = planned(counter, {
        weekNo: weekIndex + 1,
        date: spec.localDate,
        slot: kind === 'long' ? 'long' : 'quality',
        kind,
        plannedDistanceM: distanceM,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      });
      sessions.push(session);
      meters += distanceM;
      activities.push(
        run(70 + counter, spec.localDate, distanceM, paceSecPerKm, {
          plannedSessionId: session.id,
          avgHr: spec.avgHr ?? 140,
          maxHr: spec.maxHr ?? (spec.avgHr ?? 140) + 20,
          rpe: spec.rpe ?? null,
        }),
      );
    }

    return planWeek(weekIndex + 1, startDate, Math.round(meters / 100) / 10, sessions, {
      phase: weekIndex === 0 ? 'base' : 'build',
    });
  });

  return makeContext({ plan: plan(weeks), activities, ...overrides });
}

/**
 * A representative "everything present" context for determinism / non-mutation checks:
 * five plan weeks (base → build), matched and unmatched runs, run reviews, a strength
 * session, its review and one next-day follow-up. All records are valid and modest — no
 * extreme VDOT, HR or pace values.
 */
export function richContext(): EvaluateContext {
  const weeks: PlanWeek[] = [
    planWeek(
      1,
      '2026-11-09',
      30,
      [
        planned(1, {
          weekNo: 1,
          date: '2026-11-10',
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 8000,
          targets: [{ label: 'threshold', paceSecPerKm: 300 }],
        }),
        planned(2, {
          weekNo: 1,
          date: '2026-11-15',
          slot: 'long',
          kind: 'long',
          plannedDistanceM: 14000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ],
      { phase: 'base' },
    ),
    planWeek(2, '2026-11-16', 34, [
      planned(3, {
        weekNo: 2,
        date: '2026-11-17',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(4, {
        weekNo: 2,
        date: '2026-11-22',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 14000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
    planWeek(3, '2026-11-23', 36, [
      planned(5, {
        weekNo: 3,
        date: '2026-11-24',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(6, { weekNo: 3, date: '2026-11-26', slot: 'strength', kind: 'strength' }),
      planned(7, {
        weekNo: 3,
        date: '2026-11-29',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 16000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
    planWeek(4, '2026-11-30', 34, [
      planned(8, {
        weekNo: 4,
        date: '2026-12-01',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 9000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(9, {
        weekNo: 4,
        date: '2026-12-03',
        slot: 'quality',
        kind: 'easy',
        plannedDistanceM: 8000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      planned(10, { weekNo: 4, date: '2026-12-04', slot: 'strength', kind: 'strength' }),
      planned(11, {
        weekNo: 4,
        date: '2026-12-06',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 20000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
    planWeek(5, '2026-12-07', 36, [
      planned(12, { weekNo: 5, date: '2026-12-07', slot: 'strength', kind: 'strength' }),
      planned(13, {
        weekNo: 5,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        plannedDistanceM: 10000,
        targets: [{ label: 'threshold', paceSecPerKm: 300 }],
      }),
      planned(14, {
        weekNo: 5,
        date: '2026-12-13',
        slot: 'long',
        kind: 'long',
        plannedDistanceM: 22000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ];

  const activities: Activity[] = [
    run(21, '2026-11-24', 9000, 305, { plannedSessionId: fid(5), avgHr: 158, rpe: 8 }),
    run(22, '2026-12-01', 9000, 306, { plannedSessionId: fid(8), avgHr: 160, rpe: 9 }),
    run(23, '2026-12-03', 8000, 362, { plannedSessionId: fid(9), avgHr: 146 }),
    run(24, '2026-12-06', 20000, 365, { plannedSessionId: fid(11), avgHr: 150 }),
  ];

  const runReviews: RunReview[] = [
    runReview(41, {
      sessionDate: '2026-12-01',
      plannedSessionId: fid(8),
      activityId: fid(22),
      rpe: 9,
      feltStrength: 2,
    }),
    runReview(42, {
      sessionDate: '2026-12-03',
      plannedSessionId: fid(9),
      activityId: fid(23),
      rpe: 5,
      feltStrength: 4,
    }),
  ];

  return makeContext({
    plan: plan(weeks),
    activities,
    runReviews,
    strength: {
      sessions: [
        lowerBodySession(51, '2026-12-04', { plannedSessionId: fid(10) }),
        lowerBodySession(52, '2026-12-07', { plannedSessionId: fid(12) }),
      ],
      reviews: [strengthReview(61, { date: '2026-12-04', plannedSessionId: fid(10) })],
      followUps: [followUp(71, fid(61), '2026-12-05', 1)],
    },
  });
}
