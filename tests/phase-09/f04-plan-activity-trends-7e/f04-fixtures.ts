/**
 * Phase 09 F04 acceptance fixtures, oracles and the in-memory `StorageAdapter` double.
 *
 * Written from `docs/reports/phase-09/features/F04-plan-activity-trends-7e.md`
 * (REQ-F04-1..REQ-F04-12, the interface contract), `docs/reports/phase-09/plan.md`
 * and DR-107..DR-116. Every expected value comes from the `@coach/shared`,
 * `@coach/fitness`, `@coach/planner`, `@coach/coach-engine` or `apps/web/src/import/match`
 * public contracts — never from the F04 UI under test.
 *
 * The synthetic plan is deliberately tiny and fully deterministic (3 weeks, integer km):
 * Mon 2026-11-30 .. Thu 2026-12-17, with `TODAY = 2026-12-14` so one session is done,
 * one partial, two missed and four pending (plans + strength).
 */
import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import { computeReadiness, type EvaluateContext, type ReadinessResult } from '@coach/coach-engine';
import {
  activitySchema,
  derivePainLevel,
  fitnessProfileSchema,
  goalSchema,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
  toLocalDate,
  weeklyReviewSchema,
  type Activity,
  type FitnessProfile,
  type Goal,
  type NextDayFollowUp,
  type PainEntry,
  type Plan,
  type RunReview,
  type StrengthReview,
  type StrengthSession,
  type WeeklyReview,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type StorageChange,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../../../apps/web/src/app/services';

export const TIME_ZONE = 'Asia/Jakarta';
/** Monday 2026-12-14 (Asia/Jakarta). */
export const TODAY = '2026-12-14';
export const NOW = `${TODAY}T05:00:00.000Z`;
/** Sunday 2026-12-13: the weekly-review-card day. */
export const SUNDAY = '2026-12-13';
export const SUNDAY_NOW = `${SUNDAY}T05:00:00.000Z`;
export const SEED_TIME = '2026-11-01T05:00:00.000Z';
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const XSS_IMG = '<img src=x onerror=alert(1)>';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-character ULID from a numeric index (fixture helper only). */
export function ulid(index: number): string {
  let remaining = index;
  let suffix = '';

  for (let position = 0; position < 5; position += 1) {
    suffix = ALPHABET[remaining % 32] + suffix;
    remaining = Math.floor(remaining / 32);
  }

  return `01ARZ3NDEKTSV4RRFFQ69${suffix}`;
}

export function addLocalDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

export function daysBefore(localDate: string, days: number): string {
  return addLocalDays(localDate, -days);
}

export function nowOn(localDate: string): string {
  return `${localDate}T05:00:00.000Z`;
}

export function daysBetween(fromLocalDate: string, toLocalDate: string): number {
  return Math.round(
    (Date.parse(`${toLocalDate}T00:00:00.000Z`) - Date.parse(`${fromLocalDate}T00:00:00.000Z`)) /
      86_400_000,
  );
}

export function withinTrailing(localDate: string, today: string, days: number): boolean {
  const difference = daysBetween(localDate, today);
  return difference >= 0 && difference <= days;
}

export const GOAL_ID = ulid(10);
export const PROFILE_ID = ulid(11);
export const PLAN_ID = ulid(1);
export const PLAN_OLD_ID = ulid(2);
export const OLD_STRENGTH_ID = ulid(1020);

export const GOAL: Omit<Goal, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'> = {
  distance_m: 42_195,
  time_s: 14_400,
  raceDate: '2027-06-20',
};

/** Current result (2026-12-01, all-out) + an older result for the VDOT history. */
export const PROFILE_RESULTS = [
  { distance_m: 21_097.5, time_s: 8_542, date: '2026-12-01', allOut: true },
  { distance_m: 10_000, time_s: 2_700, date: '2026-05-01', allOut: true },
] as const;

export const PROFILE: Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
> = {
  results: PROFILE_RESULTS.map((result) => ({ ...result })),
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none',
};

export interface SessionFixture {
  readonly id: string;
  readonly weekNo: number;
  readonly day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
  readonly date: string;
  readonly slot: 'quality' | 'long' | 'strength';
  readonly kind: string;
  readonly title: string;
  readonly plannedDistanceM: number;
  readonly targets: readonly { label: string; paceSecPerKm: number | null }[];
  readonly strengthTemplate: 'A' | 'B' | 'C' | null;
}

export const SESSION_W1_LONG: SessionFixture = {
  id: ulid(101),
  weekNo: 1,
  day: 'mon',
  date: '2026-11-30',
  slot: 'long',
  kind: 'long',
  title: 'Week 1 long run',
  plannedDistanceM: 8_000,
  targets: [
    { label: 'easy', paceSecPerKm: 420 },
    { label: 'marathon', paceSecPerKm: 380 },
  ],
  strengthTemplate: null,
};

export const SESSION_W1_STRENGTH: SessionFixture = {
  id: ulid(102),
  weekNo: 1,
  day: 'tue',
  date: '2026-12-01',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength session A',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'A',
};

export const SESSION_W1_QUALITY: SessionFixture = {
  id: ulid(103),
  weekNo: 1,
  day: 'thu',
  date: '2026-12-03',
  slot: 'quality',
  kind: 'interval',
  title: 'Week 1 intervals',
  plannedDistanceM: 6_000,
  targets: [{ label: 'interval', paceSecPerKm: 300 }],
  strengthTemplate: null,
};

export const SESSION_W2_LONG: SessionFixture = {
  id: ulid(104),
  weekNo: 2,
  day: 'mon',
  date: '2026-12-07',
  slot: 'long',
  kind: 'long',
  title: 'Week 2 long run',
  plannedDistanceM: 12_000,
  targets: [{ label: 'easy', paceSecPerKm: 420 }],
  strengthTemplate: null,
};

export const SESSION_W2_STRENGTH: SessionFixture = {
  id: ulid(105),
  weekNo: 2,
  day: 'tue',
  date: '2026-12-08',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength session B',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'B',
};

export const SESSION_W2_QUALITY: SessionFixture = {
  id: ulid(106),
  weekNo: 2,
  day: 'thu',
  date: '2026-12-10',
  slot: 'quality',
  kind: 'interval',
  title: 'Week 2 intervals',
  plannedDistanceM: 6_000,
  targets: [{ label: 'interval', paceSecPerKm: 300 }],
  strengthTemplate: null,
};

export const SESSION_W3_LONG: SessionFixture = {
  id: ulid(107),
  weekNo: 3,
  day: 'mon',
  date: '2026-12-14',
  slot: 'long',
  kind: 'long',
  title: 'Week 3 long run',
  plannedDistanceM: 10_000,
  targets: [{ label: 'easy', paceSecPerKm: 420 }],
  strengthTemplate: null,
};

export const SESSION_W3_QUALITY: SessionFixture = {
  id: ulid(108),
  weekNo: 3,
  day: 'thu',
  date: '2026-12-17',
  slot: 'quality',
  kind: 'interval',
  title: 'Week 3 intervals',
  plannedDistanceM: 6_000,
  targets: [{ label: 'interval', paceSecPerKm: 300 }],
  strengthTemplate: null,
};

export const ALL_SESSION_TITLES = [
  SESSION_W1_LONG.title,
  SESSION_W1_STRENGTH.title,
  SESSION_W1_QUALITY.title,
  SESSION_W2_LONG.title,
  SESSION_W2_STRENGTH.title,
  SESSION_W2_QUALITY.title,
  SESSION_W3_LONG.title,
  SESSION_W3_QUALITY.title,
] as const;

function rawSession(session: SessionFixture): Record<string, unknown> {
  return {
    id: session.id,
    weekNo: session.weekNo,
    day: session.day,
    date: session.date,
    slot: session.slot,
    kind: session.kind,
    title: session.title,
    plannedDistanceM: session.plannedDistanceM,
    targets: session.targets.map((target) => ({ ...target })),
    strengthTemplate: session.strengthTemplate,
    templateSessionId: null,
  };
}

/** The three-week synthetic plan (planned km 17 / 23 / 31; week 2 is a recovery week). */
export function makeSyntheticPlan(overrides: Partial<Plan> = {}): Plan {
  const base: Record<string, unknown> = {
    id: PLAN_ID,
    schemaVersion: 1,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    deletedAt: null,
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'qa-f04-synthetic-input-hash',
    weeks: [
      {
        weekNo: 1,
        phase: 'base',
        startDate: '2026-11-30',
        plannedKm: 17,
        isRecovery: false,
        sessions: [
          rawSession(SESSION_W1_LONG),
          rawSession(SESSION_W1_STRENGTH),
          rawSession(SESSION_W1_QUALITY),
        ],
      },
      {
        weekNo: 2,
        phase: 'base',
        startDate: '2026-12-07',
        plannedKm: 23,
        isRecovery: true,
        sessions: [
          rawSession(SESSION_W2_LONG),
          rawSession(SESSION_W2_STRENGTH),
          rawSession(SESSION_W2_QUALITY),
        ],
      },
      {
        weekNo: 3,
        phase: 'build',
        startDate: '2026-12-14',
        plannedKm: 31,
        isRecovery: false,
        sessions: [rawSession(SESSION_W3_LONG), rawSession(SESSION_W3_QUALITY)],
      },
    ],
  };

  return planSchema.parse({ ...base, ...overrides });
}

/** The same plan without any target paces (used by the easy-pace trend test). */
export function makePlanWithoutTargets(): Plan {
  const plan = makeSyntheticPlan();

  return planSchema.parse({
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      sessions: week.sessions.map((session) => ({ ...session, targets: [] })),
    })),
  });
}

/** Rename one planned session (XSS test): the title is untrusted display text. */
export function renameSession(plan: Plan, sessionId: string, title: string): Plan {
  return planSchema.parse({
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      sessions: week.sessions.map((session) =>
        session.id === sessionId ? { ...session, title } : session,
      ),
    })),
  });
}

/** An older plan version carrying one extra strength session no screen may show. */
export function makeOldPlanWithExtraStrength(): Plan {
  const base = makeSyntheticPlan({
    id: PLAN_OLD_ID,
    version: 1,
    updatedAt: SEED_TIME,
  });
  const extra = rawSession({
    id: OLD_STRENGTH_ID,
    weekNo: 1,
    day: 'wed',
    date: '2026-12-02',
    slot: 'strength',
    kind: 'strength',
    title: 'Old plan strength',
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: 'C',
  });

  return planSchema.parse({
    ...base,
    weeks: base.weeks.map((week, index) =>
      index === 0 ? { ...week, sessions: [...week.sessions, extra] } : week,
    ),
  });
}

/* -------------------------------------------------------------------------- */
/* Record builders (each one is schema-validated before it is handed back)     */
/* -------------------------------------------------------------------------- */

export function envelope(iso: string = SEED_TIME): {
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: null;
} {
  return { schemaVersion: 1, createdAt: iso, updatedAt: iso, deletedAt: null };
}

export type GoalInput = Omit<
  Goal,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
export type ProfileInput = Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

export function makeGoalRecord(overrides: Partial<GoalInput> & Record<string, unknown> = {}): Goal {
  return goalSchema.parse({ ...envelope(), id: GOAL_ID, ...GOAL, ...overrides });
}

export function makeProfileRecord(
  overrides: Partial<ProfileInput> & Record<string, unknown> = {},
): FitnessProfile {
  return fitnessProfileSchema.parse({ ...envelope(), id: PROFILE_ID, ...PROFILE, ...overrides });
}

export function makeActivity(
  index: number,
  localDate: string,
  overrides: Partial<Activity> & Record<string, unknown> = {},
): Activity {
  return activitySchema.parse({
    ...envelope(),
    id: ulid(1_000 + index),
    source: 'manual',
    startTime: `${localDate}T05:00:00.000Z`,
    localDate,
    distanceM: 10_000,
    movingTimeS: 3_000,
    avgHr: 145,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  });
}

export function makeRunReview(
  index: number,
  sessionDate: string,
  overrides: Partial<RunReview> & Record<string, unknown> = {},
): RunReview {
  return runReviewSchema.parse({
    ...envelope(),
    id: ulid(2_000 + index),
    plannedSessionId: null,
    activityId: null,
    sessionDate,
    reviewedAt: `${sessionDate}T12:00:00.000Z`,
    lateByHours: 0,
    feltStrength: 4,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  });
}

/** A run review whose painLevel/painLabel are the derived level of its entries. */
export function makePainRunReview(
  index: number,
  sessionDate: string,
  pain: readonly PainEntry[],
  overrides: Partial<RunReview> & Record<string, unknown> = {},
): RunReview {
  const level = derivePainLevel(pain);

  return makeRunReview(index, sessionDate, {
    pain: pain.map((entry) => ({ ...entry })),
    painLabel: level,
    painLevel: level,
    ...overrides,
  });
}

export function makeStrengthReview(
  index: number,
  date: string,
  overrides: Partial<StrengthReview> & Record<string, unknown> = {},
): StrengthReview {
  return strengthReviewSchema.parse({
    ...envelope(),
    id: ulid(3_000 + index),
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
    reviewedAt: `${date}T20:00:00.000Z`,
    lateByHours: 0,
    ...overrides,
  });
}

export function makeStrengthSession(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> & Record<string, unknown> = {},
): StrengthSession {
  return strengthSessionSchema.parse({
    ...envelope(),
    id: ulid(4_000 + index),
    date,
    template: 'A',
    plannedSessionId: null,
    exercises: [],
    ...overrides,
  });
}

export function makeFollowUp(
  index: number,
  date: string,
  strengthReviewId: string,
  overrides: Partial<NextDayFollowUp> & Record<string, unknown> = {},
): NextDayFollowUp {
  return nextDayFollowUpSchema.parse({
    ...envelope(),
    id: ulid(4_500 + index),
    strengthReviewId,
    date,
    legSoreness: 1,
    ...overrides,
  });
}

export function makeWeeklyReviewRecord(
  index: number,
  overrides: Partial<WeeklyReview> & Record<string, unknown> = {},
): WeeklyReview {
  return weeklyReviewSchema.parse({
    ...envelope(),
    id: ulid(8_000 + index),
    weekNo: 51,
    energy: 3,
    motivation: 4,
    ...overrides,
  });
}

export const PAIN_KNEE_LEFT_5: PainEntry = {
  area: 'knee',
  side: 'left',
  severity: 5,
  effect: 'none',
};

/* -------------------------------------------------------------------------- */
/* Owner seed and engine oracles                                              */
/* -------------------------------------------------------------------------- */

export interface SeedOwnerOptions {
  readonly plan?: Plan;
  readonly seedPlan?: boolean;
  readonly seedGoal?: boolean;
  readonly seedProfile?: boolean;
  readonly planOverrides?: Partial<Plan>;
}

export interface OwnerSeed {
  readonly plan: Plan;
  readonly profile: FitnessProfile;
  readonly goal: Goal;
}

export function seedOwnerRecords(
  adapter: MemoryAdapterDouble,
  options: SeedOwnerOptions = {},
): OwnerSeed {
  const goal = makeGoalRecord();
  const profile = makeProfileRecord();

  if (options.seedGoal !== false) {
    adapter.seed('profile', goal);
  }
  if (options.seedProfile !== false) {
    adapter.seed('profile', profile);
  }

  const plan = options.plan ?? makeSyntheticPlan(options.planOverrides ?? {});

  if (options.seedPlan !== false) {
    adapter.seed('plans', plan);
  }

  return { plan, profile, goal };
}

export interface OracleContextInput {
  readonly profile: FitnessProfile;
  readonly goal: Goal;
  readonly plan: Plan;
  readonly activities?: readonly Activity[];
  readonly runReviews?: readonly RunReview[];
  readonly strengthReviews?: readonly StrengthReview[];
  readonly strengthSessions?: readonly StrengthSession[];
  readonly followUps?: readonly NextDayFollowUp[];
  readonly now?: string;
  readonly timeZone?: string;
}

/**
 * The `EvaluateContext` oracle mirroring REQ-F03-1 / the F04 card: newest records,
 * activities + run reviews of the last 12 weeks, strength of the last 4 weeks,
 * baseline + paces from `@coach/fitness`, `now` from the fixture clock.
 */
export function makeOracleContext(input: OracleContextInput): EvaluateContext {
  const now = input.now ?? NOW;
  const timeZone = input.timeZone ?? TIME_ZONE;
  const today = toLocalDate(now, timeZone);
  const baseline = selectBaselineVdot(input.profile.results, today);

  if (baseline === null) {
    throw new Error('QA fixture problem: the profile has no selectable baseline');
  }

  return {
    profile: input.profile,
    goal: input.goal,
    fitness: { baseline, paces: trainingPaces(baseline.vdot) },
    plan: input.plan,
    activities: (input.activities ?? []).filter((activity) =>
      withinTrailing(activity.localDate, today, 84),
    ),
    strength: {
      sessions: (input.strengthSessions ?? []).filter((session) =>
        withinTrailing(session.date, today, 28),
      ),
      reviews: (input.strengthReviews ?? []).filter((review) =>
        withinTrailing(review.date, today, 28),
      ),
      followUps: (input.followUps ?? []).filter((followUp) =>
        withinTrailing(followUp.date, today, 28),
      ),
    },
    runReviews: (input.runReviews ?? []).filter((review) =>
      withinTrailing(review.sessionDate, today, 84),
    ),
    recentAdvice: [],
    now,
  };
}

export function oracleReadiness(input: OracleContextInput): ReadinessResult {
  return computeReadiness(makeOracleContext(input));
}

/** True when a readiness reason code or its message words are visible as text. */
export function reasonShown(text: string, reason: { code: string; message: string }): boolean {
  const lower = text.toLowerCase();
  const code = reason.code.toLowerCase();

  if (lower.includes(code) || lower.includes(code.replace(/_/g, ' '))) {
    return true;
  }

  if (lower.includes(reason.message.toLowerCase())) {
    return true;
  }

  const words = (reason.message.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(
    (word) => !['that', 'this', 'until', 'with', 'from', 'have', 'were', 'been'].includes(word),
  );
  const matched = words.filter((word) => lower.includes(word)).length;

  return matched >= Math.min(2, words.length) && matched > 0;
}

/* -------------------------------------------------------------------------- */
/* Core trends / plan seed                                                    */
/* -------------------------------------------------------------------------- */

export interface CoreSeed extends OwnerSeed {
  readonly adapter: MemoryAdapterDouble;
  readonly activities: readonly Activity[];
  readonly services: TestServices;
  readonly baseline: NonNullable<ReturnType<typeof selectBaselineVdot>>;
  readonly paces: ReturnType<typeof trainingPaces>;
  readonly easyPace1: number;
  readonly easyPace2: number;
  readonly fastPace: number;
}

export function corePaces(): {
  baseline: NonNullable<ReturnType<typeof selectBaselineVdot>>;
  paces: ReturnType<typeof trainingPaces>;
  easyPace1: number;
  easyPace2: number;
  fastPace: number;
} {
  const baseline = selectBaselineVdot(PROFILE_RESULTS, TODAY);

  if (baseline === null) {
    throw new Error('QA fixture problem: the profile has no selectable baseline');
  }

  const paces = trainingPaces(baseline.vdot);
  const easyPace1 = Math.floor((paces.easyFast + paces.easySlow) / 2);
  const easyPace2 = Math.min(paces.easySlow - 5, easyPace1 + 15);
  const fastPace = paces.repetition + 17;

  return { baseline, paces, easyPace1, easyPace2, fastPace };
}

/**
 * Owner + synthetic plan + three activities:
 *  - A1 on 2026-11-30 (8 km at easyPace1, linked to week 1 long run) -> week 1 done;
 *  - A2 on 2026-12-03 (3 km at fastPace, unlinked) -> week 1 quality partial (50 %);
 *  - A3 on 2026-12-08 (5 km at easyPace2, unlinked) -> week 2 actual longest 5 km.
 * Actual weekly km: 11 / 5 / 0. Planned km: 17 / 23 / 31.
 */
export function seedCoreOwner(options: { targets?: boolean } = {}): CoreSeed {
  const adapter = createMemoryAdapter();
  const plan = options.targets === false ? makePlanWithoutTargets() : makeSyntheticPlan();
  const owner = seedOwnerRecords(adapter, { plan });
  const { baseline, paces, easyPace1, easyPace2, fastPace } = corePaces();

  const activities: Activity[] = [
    makeActivity(1_000, '2026-11-30', {
      distanceM: 8_000,
      movingTimeS: easyPace1 * 8,
      avgHr: 140,
      plannedSessionId: SESSION_W1_LONG.id,
    }),
    makeActivity(1_001, '2026-12-03', {
      distanceM: 3_000,
      movingTimeS: fastPace * 3,
      avgHr: 168,
    }),
    makeActivity(1_002, '2026-12-08', {
      distanceM: 5_000,
      movingTimeS: easyPace2 * 5,
      avgHr: 142,
    }),
  ];

  for (const activity of activities) {
    adapter.seed('activities', activity);
  }

  return {
    adapter,
    plan,
    activities,
    profile: owner.profile,
    goal: owner.goal,
    services: makeTestServices(adapter.adapter, NOW),
    baseline,
    paces,
    easyPace1,
    easyPace2,
    fastPace,
  };
}

/* -------------------------------------------------------------------------- */
/* 2-year performance fixture                                                 */
/* -------------------------------------------------------------------------- */

export const TWO_YEAR_WEEKS = 104;
export const TWO_YEAR_ACTIVITIES = 200;
export const TWO_YEAR_RUN_REVIEWS = 200;
export const TWO_YEAR_STRENGTH_REVIEWS = 100;

/** Monday 104 weeks before TODAY: the deterministic 2-year history start. */
export const TWO_YEAR_START = addLocalDays(TODAY, -TWO_YEAR_WEEKS * 7);

export interface TwoYearFixture {
  readonly adapter: MemoryAdapterDouble;
  readonly plan: Plan;
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly services: TestServices;
}

/**
 * 104 weeks (~312 planned sessions), 200 activities, 200 run reviews and
 * 100 strength reviews, all strictly before TODAY and schema-valid.
 */
export function buildTwoYearFixture(): TwoYearFixture {
  const adapter = createMemoryAdapter();
  const weeks: Record<string, unknown>[] = [];
  const activities: Activity[] = [];
  const runReviews: RunReview[] = [];
  const strengthReviews: StrengthReview[] = [];

  for (let index = 0; index < TWO_YEAR_WEEKS; index += 1) {
    const weekNo = index + 1;
    const start = addLocalDays(TWO_YEAR_START, index * 7);
    const phase = weekNo <= 26 ? 'base' : weekNo <= 70 ? 'build' : weekNo <= 94 ? 'peak' : 'taper';
    const longDistanceM = 8_000 + (index % 5) * 1_000;
    const qualityDistanceM = 6_000 + (index % 3) * 1_000;

    weeks.push({
      weekNo,
      phase,
      startDate: start,
      plannedKm: 20 + (index % 7) * 5,
      isRecovery: weekNo % 4 === 0,
      sessions: [
        {
          id: ulid(10_000 + index * 10),
          weekNo,
          day: 'mon',
          date: start,
          slot: 'long',
          kind: 'long',
          title: `Week ${weekNo} long run`,
          plannedDistanceM: longDistanceM,
          targets: [{ label: 'easy', paceSecPerKm: 420 }],
          strengthTemplate: null,
          templateSessionId: null,
        },
        {
          id: ulid(10_001 + index * 10),
          weekNo,
          day: 'tue',
          date: addLocalDays(start, 1),
          slot: 'strength',
          kind: 'strength',
          title: `Strength ${(['A', 'B', 'C'] as const)[index % 3]}`,
          plannedDistanceM: 0,
          targets: [],
          strengthTemplate: (['A', 'B', 'C'] as const)[index % 3],
          templateSessionId: null,
        },
        {
          id: ulid(10_002 + index * 10),
          weekNo,
          day: 'thu',
          date: addLocalDays(start, 3),
          slot: 'quality',
          kind: 'interval',
          title: `Week ${weekNo} intervals`,
          plannedDistanceM: qualityDistanceM,
          targets: [{ label: 'interval', paceSecPerKm: 300 }],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    });
  }

  const plan = planSchema.parse({
    ...envelope(),
    id: PLAN_ID,
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: 'qa-f04-two-year-input-hash',
    weeks,
  });

  seedOwnerRecords(adapter, { plan });

  for (let index = 0; index < TWO_YEAR_ACTIVITIES; index += 1) {
    const week = Math.floor(index / 2);
    const weekStart = addLocalDays(TWO_YEAR_START, week * 7);
    const localDate = index % 2 === 0 ? weekStart : addLocalDays(weekStart, 2);
    const distanceM = 7_000 + (index % 5) * 1_000;
    const activity = makeActivity(10_000 + index, localDate, {
      id: ulid(50_000 + index),
      source: index % 2 === 0 ? 'fit' : 'manual',
      distanceM,
      movingTimeS: Math.round(distanceM * 0.3 + (index % 10) * 5),
      avgHr: 140 + (index % 15),
    });
    activities.push(activity);
    adapter.seed('activities', activity);

    const baseReview = {
      id: ulid(70_000 + index),
      feltStrength: 1 + (index % 5),
      rpe: 1 + (index % 10),
      challenges: index % 7 === 0 ? ['legs_heavy'] : [],
      reviewedAt: `${localDate}T12:00:00.000Z`,
    };
    const review =
      index % 20 === 0
        ? makePainRunReview(10_000 + index, localDate, [PAIN_KNEE_LEFT_5], baseReview)
        : makeRunReview(10_000 + index, localDate, baseReview);
    runReviews.push(review);
    adapter.seed('runReviews', review);
  }

  for (let index = 0; index < TWO_YEAR_STRENGTH_REVIEWS; index += 1) {
    const weekStart = addLocalDays(TWO_YEAR_START, index * 7);
    const date = addLocalDays(weekStart, 1);
    const review = makeStrengthReview(10_000 + index, date, {
      id: ulid(90_000 + index),
      template: (['A', 'B', 'C'] as const)[index % 3],
      strengthFeel: 1 + (index % 5),
      rpe: 1 + (index % 10),
      exercises: [
        {
          exerciseId: 'squat-or-leg-press',
          skipped: false,
          sets: [
            {
              setNo: 1,
              plannedReps: 8,
              plannedWeightKg: 40,
              reps: 8,
              weightKg: 40 + (index % 5) * 2.5,
              done: true,
            },
          ],
          repsInReserve: index % 5,
          extraSetsPossible: 1,
        },
      ],
    });
    strengthReviews.push(review);
    adapter.seed('strengthReviews', review);
  }

  return {
    adapter,
    plan,
    activities,
    runReviews,
    strengthReviews,
    services: makeTestServices(adapter.adapter, NOW),
  };
}

/* -------------------------------------------------------------------------- */
/* Stateful in-memory StorageAdapter double                                   */
/* -------------------------------------------------------------------------- */

export interface MemoryAdapterDouble {
  readonly adapter: StorageAdapter;
  readonly storage: Map<CollectionName, SyncableRecord[]>;
  readonly writes: { collection: CollectionName; record: SyncableRecord }[];
  readonly deletes: { collection: CollectionName; id: string }[];
  readonly reads: { collection: CollectionName; id?: string }[];
  readonly lists: { collection: CollectionName; query?: ListQuery }[];
  seed(collection: CollectionName, record: SyncableRecord): void;
  replace(collection: CollectionName, record: SyncableRecord): void;
  rows(collection: CollectionName): readonly SyncableRecord[];
  setFailWrite(predicate: ((collection: CollectionName) => boolean) | null): void;
  setLoadGate(gate: Promise<void> | null, fail?: boolean): void;
  emitChange(collection: CollectionName, id: string): void;
  subscriberCount(): number;
  writeCollections(): readonly CollectionName[];
}

export function createMemoryAdapter(): MemoryAdapterDouble {
  const storage = new Map<CollectionName, SyncableRecord[]>();
  for (const name of COLLECTION_NAMES) {
    storage.set(name, []);
  }

  const writes: MemoryAdapterDouble['writes'] = [];
  const deletes: MemoryAdapterDouble['deletes'] = [];
  const reads: MemoryAdapterDouble['reads'] = [];
  const lists: MemoryAdapterDouble['lists'] = [];
  const subscribers = new Set<(change: StorageChange) => void>();
  let failWrite: ((collection: CollectionName) => boolean) | null = null;
  let loadGate: Promise<void> | null = null;
  let loadFail = false;

  const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  const collection = (name: CollectionName): SyncableRecord[] => {
    const rows = storage.get(name);
    if (rows === undefined) throw new Error(`unknown collection ${name}`);
    return rows;
  };
  const waitGate = async (): Promise<void> => {
    if (loadGate !== null) await loadGate;
    if (loadFail) throw new Error('storage offline');
  };

  const adapter: StorageAdapter = {
    read: (async (name: CollectionName, id?: string) => {
      reads.push({ collection: name, id });
      await waitGate();
      const rows = collection(name);
      if (id === undefined) return clone(rows) as unknown as SyncableRecord;
      return clone(rows.find((row) => row.id === id) ?? null);
    }) as StorageAdapter['read'],
    write: async (name: CollectionName, record: SyncableRecord) => {
      if (failWrite?.(name) === true) throw new Error('storage offline');
      writes.push({ collection: name, record: clone(record) });
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === record.id);
      if (at === -1) rows.push(clone(record));
      else rows[at] = clone(record);
    },
    list: async (name: CollectionName, query?: ListQuery) => {
      lists.push({ collection: name, query });
      await waitGate();
      const rows = collection(name);
      const visible =
        query?.includeDeleted === true ? rows : rows.filter((row) => row.deletedAt === null);
      return clone(visible);
    },
    delete: async (name: CollectionName, id: string) => {
      if (failWrite?.(name) === true) throw new Error('storage offline');
      deletes.push({ collection: name, id });
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === id);
      if (at !== -1) rows.splice(at, 1);
    },
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: Object.fromEntries(
        COLLECTION_NAMES.map((name) => [name, clone(collection(name))]),
      ) as ExportBlob['collections'],
    }),
    import: async (): Promise<ImportResult> => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: (callback: (change: StorageChange) => void) => {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },
  };

  return {
    adapter,
    storage,
    writes,
    deletes,
    reads,
    lists,
    seed(name, record) {
      collection(name).push(clone(record));
    },
    replace(name, record) {
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === record.id);
      if (at === -1) rows.push(clone(record));
      else rows[at] = clone(record);
    },
    rows(name) {
      return clone(collection(name)).filter((row) => row.deletedAt === null);
    },
    setFailWrite(predicate) {
      failWrite = predicate;
    },
    setLoadGate(gate, fail = false) {
      loadGate = gate;
      loadFail = fail;
    },
    emitChange(name, id) {
      for (const callback of [...subscribers]) {
        callback({ collection: name, id, type: 'write' });
      }
    },
    subscriberCount() {
      return subscribers.size;
    },
    writeCollections() {
      return writes.map((entry) => entry.collection);
    },
  };
}

export interface TestServices extends AppServices {
  setNow(iso: string): void;
  advanceMs(ms: number): void;
}

export function makeTestServices(adapter: StorageAdapter, initialNow: string): TestServices {
  let current = initialNow;

  return {
    adapter,
    now: () => current,
    timeZone: TIME_ZONE,
    setNow(iso: string) {
      current = iso;
    },
    advanceMs(ms: number) {
      current = new Date(Date.parse(current) + ms).toISOString();
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Contract export loader (filename-agnostic)                                  */
/* -------------------------------------------------------------------------- */

const f04ModuleMap = import.meta.glob(
  [
    '../../../apps/web/src/dashboard/**/*.{ts,tsx}',
    '../../../apps/web/src/reviews/**/*.{ts,tsx}',
    '../../../apps/web/src/app/**/*.{ts,tsx}',
    '../../../apps/web/src/ui/**/*.{ts,tsx}',
    '!../../../apps/web/src/dashboard/**/*.test.{ts,tsx}',
    '!../../../apps/web/src/reviews/**/*.test.{ts,tsx}',
    '!../../../apps/web/src/app/**/*.test.{ts,tsx}',
    '!../../../apps/web/src/ui/**/*.test.{ts,tsx}',
  ],
  { eager: true },
) as Record<string, Record<string, unknown>>;

export function f04ModulePaths(): readonly string[] {
  return Object.keys(f04ModuleMap).sort();
}

export function f04Export<T = unknown>(name: string): T {
  for (const modulePath of f04ModulePaths()) {
    const module = f04ModuleMap[modulePath];

    if (module !== undefined && Object.prototype.hasOwnProperty.call(module, name)) {
      return module[name] as T;
    }
  }

  throw new Error(
    `F04 contract export "${name}" was not found in: ${
      f04ModulePaths().join(', ') || '(no F04 modules loaded)'
    }`,
  );
}

export function f04HasExport(name: string): boolean {
  return f04ModulePaths().some((modulePath) => {
    const module = f04ModuleMap[modulePath];
    return module !== undefined && Object.prototype.hasOwnProperty.call(module, name);
  });
}

/** The pure predicate contract of the card: `(localDate, existing) => boolean`. */
export type WeeklyReviewDueFn = (localDate: string, existing: readonly WeeklyReview[]) => boolean;

/** The save contract of the card: validates with `weeklyReviewSchema` and writes `weeklyReviews`. */
export type SaveWeeklyReviewFn = (services: AppServices, input: unknown) => Promise<unknown>;
