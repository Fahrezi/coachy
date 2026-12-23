/**
 * Phase 08 F03 — synthetic fixtures for the readiness §6.1 and R15–R22 acceptance
 * suite (F03 card; DR-95, DR-97, DR-98).
 *
 * Written from `docs/reports/phase-08/features/F03-readiness-and-r15-r22.md` and the
 * Phase 08 plan only — nothing is copied out of the rule implementation. Every record is
 * synthetic and deterministic: fixed dates around the injected `now`, fixed ULIDs, no
 * clock, no randomness, no network, no real health data.
 *
 * Calendar anchors (DR-97 item 2 — the written date of `now` is the local date):
 * - `NOW` = 2026-12-07 (Monday). `TODAY` is that written local date.
 * - "Last 7 days" spans 2026-11-30 … 2026-12-07 (diff 0–7 inclusive).
 * - "Prior 28 days" background runs sit on 2026-11-10, 11-16, 11-22 and 11-28
 *   (80 km total) so the load ratio stays below 1.3 while acute runs exist.
 * - Plan weeks are Monday-anchored (11-30, 12-07, 12-14, 12-21).
 */
import type { BaselineVdot, TrainingPaces } from '@coach/fitness';
import type {
  Activity,
  BodyArea,
  CompletionReason,
  FitnessProfile,
  Goal,
  NextDayFollowUp,
  PainEntry,
  Plan,
  PlannedSession,
  PlanWeek,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import type { EvaluateContext } from '../../../packages/coach-engine/src/index';

/** Monday 2026-12-07T08:00:00Z — the local date is 2026-12-07 (DR-97 item 2). */
export const NOW = '2026-12-07T08:00:00.000Z';

/** The written local date of `NOW`. */
export const TODAY = '2026-12-07';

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

/** `date` shifted by `days` calendar days (fixture helper only). */
export function addLocalDays(date: string, days: number): string {
  const time = Date.parse(`${date}T00:00:00.000Z`) + days * 86_400_000;
  return new Date(time).toISOString().slice(0, 10);
}

/** The Monday of the ISO week containing `date`. */
export function mondayOf(date: string): string {
  const time = Date.parse(`${date}T00:00:00.000Z`);
  const weekday = new Date(time).getUTCDay();
  const sinceMonday = (weekday + 6) % 7;
  return new Date(time - sinceMonday * 86_400_000).toISOString().slice(0, 10);
}

/** Deep clone for before/after comparisons. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Stable JSON used for byte-identical input/context checks. */
export function snapshotJson(value: unknown): string {
  return JSON.stringify(value);
}

/** Default training paces. */
export const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};

/** Default baseline: measured, 22 days before `NOW`. */
export const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-11-15', allOut: true },
};

/** Default goal: marathon on 2027-02-14 (10 weeks after `NOW`). */
export const GOAL: Goal = {
  ...ENVELOPE,
  id: fid(92),
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-02-14',
};

/** Default profile: maxHr 180 / restingHr 60. */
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

/* ---------------------------------------------------------------------------------------------
 * Activities
 * ------------------------------------------------------------------------------------------- */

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

/** One run with an exact pace: `movingTimeS = km × paceSecPerKm`. */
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

/**
 * Four background easy runs totalling 80 km in the 28 days before the last-7-day window
 * (2026-11-10, 11-16, 11-22, 11-28). They keep the acute:chronic load ratio well below
 * 1.3 whenever a fixture adds a small acute load, and they are never matched to a planned
 * session or a review.
 */
export function chronicBackgroundRuns(): Activity[] {
  return [
    run(101, '2026-11-10', 20000, 360),
    run(102, '2026-11-16', 20000, 360),
    run(103, '2026-11-22', 20000, 360),
    run(104, '2026-11-28', 20000, 360),
  ];
}

/* ---------------------------------------------------------------------------------------------
 * Plan
 * ------------------------------------------------------------------------------------------- */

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

/** A planned-format session specification for `schedulePlan`. */
export interface PlannedSpec {
  /** Session index (`fid(index)`). */
  readonly id: number;
  readonly date: string;
  readonly slot: PlannedSession['slot'];
  readonly kind: string;
  readonly phase?: PlanWeek['phase'];
  readonly plannedDistanceM?: number;
  readonly targets?: PlannedSession['targets'];
}

/**
 * A plan built from session specifications, grouped into Monday-anchored weeks sorted by
 * `startDate`; each week carries the phase of its first specified session (default `build`).
 */
export function schedulePlan(specs: readonly PlannedSpec[]): Plan {
  const ordered = [...specs].sort(
    (left, right) => left.date.localeCompare(right.date) || left.id - right.id,
  );
  const weekStarts = [...new Set(ordered.map((spec) => mondayOf(spec.date)))].sort();
  const weeks = weekStarts.map((startDate, weekIndex) => {
    const weekSpecs = ordered.filter((spec) => mondayOf(spec.date) === startDate);
    const sessions = weekSpecs.map((spec) =>
      planned(spec.id, {
        weekNo: weekIndex + 1,
        date: spec.date,
        slot: spec.slot,
        kind: spec.kind,
        plannedDistanceM: spec.plannedDistanceM ?? 8000,
        targets: spec.targets ?? [],
      }),
    );
    const phase = weekSpecs.find((spec) => spec.phase !== undefined)?.phase ?? 'build';
    const meters = weekSpecs.reduce((sum, spec) => sum + (spec.plannedDistanceM ?? 8000), 0);
    return planWeek(weekIndex + 1, startDate, Math.round(meters / 100) / 10, sessions, { phase });
  });
  return plan(weeks);
}

/** The default (empty) plan: one far-past week, so no rule or readiness arm can fire. */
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

/**
 * A standard three-week block around `NOW`, every week in `phase`:
 * 12-07 week — easy 12-08 (id 11), strength 12-09 (id 12);
 * 12-14 week — quality 12-15 (id 13), strength 12-16 (id 14);
 * 12-21 week — long 12-27 (id 15).
 * Gives strength rules a future strength session to target and the readiness rules a
 * current-phase week without any past activity (zero chronic load → no load-ratio amber).
 */
export function phasePlan(phase: PlanWeek['phase']): Plan {
  return schedulePlan([
    {
      id: 11,
      date: '2026-12-08',
      slot: 'quality',
      kind: 'easy',
      phase,
      plannedDistanceM: 8000,
      targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
    },
    { id: 12, date: '2026-12-09', slot: 'strength', kind: 'strength', phase },
    {
      id: 13,
      date: '2026-12-15',
      slot: 'quality',
      kind: 'quality',
      phase,
      plannedDistanceM: 9000,
      targets: [{ label: 'threshold', paceSecPerKm: 300 }],
    },
    { id: 14, date: '2026-12-16', slot: 'strength', kind: 'strength', phase },
    {
      id: 15,
      date: '2026-12-27',
      slot: 'long',
      kind: 'long',
      phase,
      plannedDistanceM: 20000,
      targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
    },
  ]);
}

/* ---------------------------------------------------------------------------------------------
 * Run reviews
 * ------------------------------------------------------------------------------------------- */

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
    completion: 'as_planned',
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  };
}

/** One pain entry (side `left`, effect `none` unless overridden). */
export function painEntry(
  area: BodyArea,
  severity: number,
  overrides: Partial<PainEntry> = {},
): PainEntry {
  return { area, side: 'left', severity, effect: 'none', ...overrides };
}

/**
 * A run review whose pain entry derives `pain` (severity >= `painSeverityMin` = 4).
 * The stored label and derived level are both `pain`, as the review schema requires.
 */
export function painRunReview(
  index: number,
  sessionDate: string,
  area: BodyArea,
  severity = 6,
  overrides: Partial<RunReview> = {},
): RunReview {
  return runReview(index, {
    sessionDate,
    painLabel: 'pain',
    pain: [painEntry(area, severity)],
    painLevel: 'pain',
    ...overrides,
  });
}

/**
 * A run review whose pain entry derives `niggle` (severity below 4 and no escalating
 * character/effect), with the label and level set to `niggle`.
 */
export function niggleRunReview(
  index: number,
  sessionDate: string,
  area: BodyArea,
  severity = 2,
  overrides: Partial<RunReview> = {},
): RunReview {
  return runReview(index, {
    sessionDate,
    painLabel: 'niggle',
    pain: [painEntry(area, severity)],
    painLevel: 'niggle',
    ...overrides,
  });
}

/** A skipped run review: `feltStrength` and `rpe` are null (Review §2.1, DR-19). */
export function skippedRunReview(
  index: number,
  sessionDate: string,
  completionReason: CompletionReason,
  overrides: Partial<RunReview> = {},
): RunReview {
  return runReview(index, {
    sessionDate,
    completion: 'skipped',
    completionReason,
    feltStrength: null,
    rpe: null,
    ...overrides,
  });
}

/** A shortened run review carrying a completion reason. */
export function shortenedRunReview(
  index: number,
  sessionDate: string,
  completionReason: CompletionReason,
  overrides: Partial<RunReview> = {},
): RunReview {
  return runReview(index, {
    sessionDate,
    completion: 'shortened',
    completionReason,
    ...overrides,
  });
}

/* ---------------------------------------------------------------------------------------------
 * Strength sessions, reviews and follow-ups
 * ------------------------------------------------------------------------------------------- */

/** One logged strength session for the given exercise ids (3 × 5 at 80 kg, done). */
export function strengthSession(
  index: number,
  date: string,
  exerciseIds: readonly string[],
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return {
    ...ENVELOPE,
    id: fid(index),
    date,
    template: 'A',
    plannedSessionId: null,
    exercises: exerciseIds.map((exerciseId) => ({
      exerciseId,
      name: exerciseId.replace(/_/g, ' '),
      skipped: false,
      skipReason: null,
      sets: [1, 2, 3].map((setNo) => ({
        setNo,
        plannedReps: 5,
        plannedWeightKg: 80,
        reps: 5,
        weightKg: 80,
        done: true,
      })),
    })),
    ...overrides,
  };
}

/** A heavy lower-body strength session (back squat + deadlift). */
export function lowerBodyStrengthSession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return strengthSession(index, date, ['back_squat', 'deadlift'], overrides);
}

/** An upper-body-only strength session (bench press + bent row). */
export function upperBodyStrengthSession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> = {},
): StrengthSession {
  return strengthSession(index, date, ['bench_press', 'bent_row'], {
    template: 'B',
    ...overrides,
  });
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

/** One reviewed strength exercise: sets log the planned reps by default (all reached). */
export interface ExerciseSpec {
  /** Logged weight on every set (default 80 kg). */
  readonly weightKg?: number;
  /** Planned reps on every set (default 5). */
  readonly plannedReps?: number;
  /** Logged reps on every set (default: the planned reps — all working sets reached). */
  readonly reps?: number;
  readonly setCount?: number;
  readonly rir?: number;
  readonly extraSetsPossible?: number;
  readonly form?: 'clean' | 'ok' | 'breaking_down';
  readonly difficulty?: 'easier' | 'as_expected' | 'harder';
}

/**
 * One reviewed exercise. Optional answers are only emitted when supplied, so a fixture can
 * leave `form` / `difficulty` / `repsInReserve` absent entirely (missing-field edge cases).
 */
export function exerciseReview(
  exerciseId: string,
  spec: ExerciseSpec = {},
): StrengthExerciseReview {
  const plannedReps = spec.plannedReps ?? 5;
  const reps = spec.reps ?? plannedReps;
  const weightKg = spec.weightKg ?? 80;
  const setCount = spec.setCount ?? 3;
  const sets = Array.from({ length: setCount }, (_, position) => ({
    setNo: position + 1,
    plannedReps,
    plannedWeightKg: weightKg,
    reps,
    weightKg,
    done: true,
  }));

  const exercise: StrengthExerciseReview = { exerciseId, sets };
  if (spec.rir !== undefined) {
    exercise.repsInReserve = spec.rir;
  }
  if (spec.extraSetsPossible !== undefined) {
    exercise.extraSetsPossible = spec.extraSetsPossible;
  }
  if (spec.form !== undefined) {
    exercise.form = spec.form;
  }
  if (spec.difficulty !== undefined) {
    exercise.difficulty = spec.difficulty;
  }
  return exercise;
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

/* ---------------------------------------------------------------------------------------------
 * Context
 * ------------------------------------------------------------------------------------------- */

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

/** A strength context from the three lists. */
export function strengthContext(
  sessions: readonly StrengthSession[],
  reviews: readonly StrengthReview[],
  followUps: readonly NextDayFollowUp[],
): EvaluateContext['strength'] {
  return { sessions, reviews, followUps };
}
