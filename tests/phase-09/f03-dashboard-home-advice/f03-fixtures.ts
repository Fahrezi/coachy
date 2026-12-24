/**
 * Phase 09 F03 acceptance fixtures, oracle context/apply builders, a deterministic
 * in-memory `StorageAdapter` double and a filename-agnostic loader for the
 * contracted F03 advice exports.
 *
 * Written from `docs/reports/phase-09/features/F03-dashboard-home-advice.md`
 * (REQ-F03-1..REQ-F03-10, the interface contract), the phase-09 plan and
 * DR-107..DR-115. Every expected value comes from the `@coach/shared`,
 * `@coach/fitness`, `@coach/planner` and `@coach/coach-engine` public barrels —
 * never from the F03 UI under test.
 *
 * The `EvaluateContext` oracle mirrors REQ-F03-1 exactly (newest valid profile +
 * goal, `selectBaselineVdot`/`trainingPaces` at the local date of `now`, newest
 * plan, activities of the last 12 weeks, strength of the last 4 weeks, run
 * reviews of the last 12 weeks, `now` from `AppServices`), so a context the
 * implementation builds differently changes the engine output and fails.
 */
import builtinTemplateRaw from '../../../templates/marathon-2day-v1.json?raw';

import { selectBaselineVdot, trainingPaces } from '@coach/fitness';
import { generatePlan, parseTemplate } from '@coach/planner';
import {
  activitySchema,
  adviceSchema,
  adjustmentSchema,
  derivePainLevel,
  fitnessProfileSchema,
  formatDuration,
  formatPace,
  goalSchema,
  nextDayFollowUpSchema,
  planSchema,
  runReviewSchema,
  strengthReviewSchema,
  strengthSessionSchema,
  toLocalDate,
  type Activity,
  type Adjustment,
  type Advice,
  type FitnessProfile,
  type Goal,
  type NextDayFollowUp,
  type PainEntry,
  type Plan,
  type PlannedSession,
  type RunReview,
  type StrengthReview,
  type StrengthSession,
  type Template,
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
import {
  applyAdjustment,
  computeReadiness,
  evaluate,
  validateAdjustment,
  type AdjustmentContext,
  type AdjustmentDraft,
  type AppliedAdjustment,
  type EngineAdvice,
  type EvaluateContext,
  type ValidationResult,
} from '@coach/coach-engine';

import type { AppServices } from '../../../apps/web/src/app/services';

export const TIME_ZONE = 'Asia/Jakarta';
/** Wednesday 2026-11-25 local: the plan start below is the next Monday. */
export const PLAN_NOW = '2026-11-25T05:00:00.000Z';
/** Monday 2026-11-30: the first plan week. */
export const PLAN_START = '2026-11-30';
export const SEED_TIME = '2026-11-20T05:00:00.000Z';
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const XSS_IMG = '<img src=x onerror=alert(1)>';
export const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;
export const ISO_INSTANT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/** The three windows of REQ-F03-1, in days. */
export const ACTIVITY_WINDOW_DAYS = 12 * 7;
export const STRENGTH_WINDOW_DAYS = 4 * 7;
export const REVIEW_WINDOW_DAYS = 12 * 7;

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-char ULID from a two-digit index (fixture helper only). */
export function sid(index: number): string {
  const suffix = String(index)
    .padStart(2, '0')
    .split('')
    .map((digit) => ALPHABET[Number(digit)])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`;
}

export const GOAL_ID = sid(10);
export const PROFILE_ID = sid(11);
export const PROFILE_NEWER_ID = sid(12);
export const PLAN_V1_ID = sid(20);
export const PLAN_V2_ID = sid(21);

/* -------------------------------------------------------------------------- */
/* Appendix A goal and profile (the F02 demo values, reused verbatim)          */
/* -------------------------------------------------------------------------- */

export type GoalInput = Omit<
  Goal,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;
export type FitnessProfileInput = Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

export const GOAL: GoalInput = {
  distance_m: 42_195,
  time_s: 14_400,
  raceDate: '2027-06-20',
};

export const PROFILE: FitnessProfileInput = {
  results: [{ distance_m: 21_097.5, time_s: 8_542, date: '2026-08-23', allOut: true }],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none',
};

/* -------------------------------------------------------------------------- */
/* Pure local-date arithmetic (fixtures only — UTC, never the host zone)       */
/* -------------------------------------------------------------------------- */

export function addLocalDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

export function daysBefore(localDate: string, days: number): string {
  return addLocalDays(localDate, -days);
}

export function localDateOf(nowIso: string, timeZone = TIME_ZONE): string {
  return toLocalDate(nowIso, timeZone);
}

/** An afternoon instant on a local date: the UTC and local calendar dates agree. */
export function nowOn(localDate: string): string {
  return `${localDate}T05:00:00.000Z`;
}

export function dayNumber(localDate: string): number {
  return Math.round(Date.parse(`${localDate}T00:00:00.000Z`) / 86_400_000);
}

/* -------------------------------------------------------------------------- */
/* Template, plan and pace oracles                                             */
/* -------------------------------------------------------------------------- */

export function builtinTemplateText(): string {
  return builtinTemplateRaw;
}

export function builtinTemplate(): Template {
  return parseTemplate(builtinTemplateText());
}

export function baselineAt(today: string) {
  const baseline = selectBaselineVdot(PROFILE.results, today);
  if (baseline === null) {
    throw new Error('QA fixture problem: the profile has no selectable baseline');
  }
  return baseline;
}

export function pacesAt(today: string) {
  return trainingPaces(baselineAt(today).vdot);
}

/**
 * The plan oracle: `generatePlan` over the Appendix A profile and the built-in
 * template. `generatePlan` reads its fifth argument as the local "now", so
 * passing the Monday `PLAN_START` makes that Monday the plan's first week (the
 * F02 fixture convention) while the baseline is still selected at `planNow`.
 */
export function ownerPlan(startDate = PLAN_START, planNow = PLAN_NOW): Plan {
  const baseline = baselineAt(localDateOf(planNow));

  return generatePlan(
    builtinTemplate(),
    PROFILE,
    GOAL,
    { currentVdot: baseline.vdot, confidence: baseline.confidence },
    startDate,
  ).plan;
}

/* -------------------------------------------------------------------------- */
/* Context and adjustment oracles                                              */
/* -------------------------------------------------------------------------- */

export interface StoredRecords {
  readonly goal: Goal | null;
  readonly profile: FitnessProfile | null;
  readonly plan: Plan | null;
  readonly plans: readonly Plan[];
  readonly activities: readonly Activity[];
  readonly strengthSessions: readonly StrengthSession[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly followUps: readonly NextDayFollowUp[];
  readonly runReviews: readonly RunReview[];
  readonly advice: readonly Advice[];
  readonly adjustments: readonly Adjustment[];
}

/** Newest `updatedAt` wins; a tie keeps the smaller id (DR-110 B). */
export function pickNewest<T extends { updatedAt: string; id: string }>(
  records: readonly T[],
): T | null {
  let newest: T | null = null;

  for (const candidate of records) {
    if (newest === null) {
      newest = candidate;
      continue;
    }

    const candidateMs = Date.parse(candidate.updatedAt);
    const newestMs = Date.parse(newest.updatedAt);

    if (candidateMs > newestMs) {
      newest = candidate;
      continue;
    }

    if (candidateMs === newestMs && candidate.id.localeCompare(newest.id) < 0) {
      newest = candidate;
    }
  }

  return newest;
}

function parseRows<T>(
  rows: readonly SyncableRecord[],
  schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false } },
): T[] {
  const parsed: T[] = [];

  for (const row of rows) {
    const result = schema.safeParse(row);

    if (result.success) {
      parsed.push(result.data);
    }
  }

  return parsed;
}

function inWindow(localDate: string, today: string, days: number): boolean {
  const difference = dayNumber(today) - dayNumber(localDate);
  return difference >= 0 && difference <= days;
}

/**
 * The records the F03 context builder must read, parsed and selected exactly as
 * DR-110 B requires (schemas per collection, newest `updatedAt`, tie-break `id`).
 */
export function readStored(adapter: MemoryAdapterDouble): StoredRecords {
  const plans = parseRows(adapter.rows('plans'), planSchema);

  return {
    goal: pickNewest(parseRows(adapter.rows('profile'), goalSchema)),
    profile: pickNewest(parseRows(adapter.rows('profile'), fitnessProfileSchema)),
    plan: pickNewest(plans),
    plans,
    activities: parseRows(adapter.rows('activities'), activitySchema),
    strengthSessions: parseRows(adapter.rows('strength'), strengthSessionSchema),
    strengthReviews: parseRows(adapter.rows('strengthReviews'), strengthReviewSchema),
    followUps: parseRows(adapter.rows('followUps'), nextDayFollowUpSchema),
    runReviews: parseRows(adapter.rows('runReviews'), runReviewSchema),
    advice: parseRows(adapter.rows('advice'), adviceSchema),
    adjustments: parseRows(adapter.rows('adjustments'), adjustmentSchema),
  };
}

/** REQ-F03-1: the `EvaluateContext` oracle. `null` when the context cannot be completed. */
export function oracleContext(
  records: StoredRecords,
  now: string,
  timeZone = TIME_ZONE,
): EvaluateContext | null {
  if (records.profile === null || records.goal === null || records.plan === null) {
    return null;
  }

  const today = localDateOf(now, timeZone);
  const baseline = selectBaselineVdot(records.profile.results, today);

  if (baseline === null) {
    return null;
  }

  return {
    profile: records.profile,
    goal: records.goal,
    fitness: { baseline, paces: trainingPaces(baseline.vdot) },
    plan: records.plan,
    activities: records.activities.filter((activity) =>
      inWindow(activity.localDate, today, ACTIVITY_WINDOW_DAYS),
    ),
    strength: {
      sessions: records.strengthSessions.filter((session) =>
        inWindow(session.date, today, STRENGTH_WINDOW_DAYS),
      ),
      reviews: records.strengthReviews.filter((review) =>
        inWindow(review.date, today, STRENGTH_WINDOW_DAYS),
      ),
      followUps: records.followUps.filter((followUp) =>
        inWindow(followUp.date, today, STRENGTH_WINDOW_DAYS),
      ),
    },
    runReviews: records.runReviews.filter((review) =>
      inWindow(review.sessionDate, today, REVIEW_WINDOW_DAYS),
    ),
    // R16 is the only rule that reads `recentAdvice`; the fixtures never carry the
    // challenge history R16 needs, so an empty history is output-equivalent.
    recentAdvice: [],
    now,
  };
}

/** The evaluate oracle for one adapter state. */
export function oracleEvaluate(
  adapter: MemoryAdapterDouble,
  now: string,
  timeZone = TIME_ZONE,
): { context: EvaluateContext; advice: EngineAdvice[]; adjustments: AdjustmentDraft[] } {
  const context = oracleContext(readStored(adapter), now, timeZone);

  if (context === null) {
    throw new Error('QA fixture problem: the oracle context needs a profile, goal and plan');
  }

  const result = evaluate(null, context);

  return { context, advice: result.advice, adjustments: result.adjustments };
}

/** The adjustment context of REQ-F03-4: the evaluate context plus readiness, stored
 * adjustments and the built-in template when `plan.templateId` matches it. */
export function oracleAdjustmentContext(
  records: StoredRecords,
  now: string,
  existingAdjustments: readonly Adjustment[],
  timeZone = TIME_ZONE,
): AdjustmentContext {
  const context = oracleContext(records, now, timeZone);

  if (context === null) {
    throw new Error('QA fixture problem: the oracle context needs a profile, goal and plan');
  }

  return {
    ...context,
    readiness: computeReadiness(context),
    existingAdjustments,
    template: context.plan.templateId === builtinTemplate().id ? builtinTemplate() : null,
  };
}

/** The draft the shipped engine sees for a stored adjustment record. */
export function draftFromAdjustment(adjustment: Adjustment): AdjustmentDraft {
  return {
    type: adjustment.type,
    params: adjustment.params,
    reason: adjustment.reason,
    ruleId: adjustment.ruleId,
    source: adjustment.source,
    targetWeekNo: adjustment.targetWeekNo,
    targetSessionId: adjustment.targetSessionId,
  };
}

/** `validateAdjustment` over one stored adjustment record. */
export function oracleValidate(
  records: StoredRecords,
  now: string,
  adjustment: Adjustment,
  existingAdjustments: readonly Adjustment[] = [],
): ValidationResult {
  return validateAdjustment(
    draftFromAdjustment(adjustment),
    oracleAdjustmentContext(records, now, existingAdjustments),
  );
}

/** `applyAdjustment` over one stored adjustment record. */
export function oracleApply(
  records: StoredRecords,
  now: string,
  adjustment: Adjustment,
  existingAdjustments: readonly Adjustment[] = [],
): AppliedAdjustment {
  return applyAdjustment(
    requirePlan(records),
    draftFromAdjustment(adjustment),
    oracleAdjustmentContext(records, now, existingAdjustments),
  );
}

export function requirePlan(records: StoredRecords): Plan {
  if (records.plan === null) {
    throw new Error('QA fixture problem: no plan is stored');
  }

  return records.plan;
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

export function makeGoalRecord(
  overrides: Partial<GoalInput> & Record<string, unknown> = {},
): SyncableRecord & Record<string, unknown> {
  return { ...envelope(), id: GOAL_ID, ...GOAL, ...overrides };
}

export function makeProfileRecord(
  overrides: Partial<FitnessProfileInput> & Record<string, unknown> = {},
): SyncableRecord & Record<string, unknown> {
  return { ...envelope(), id: PROFILE_ID, ...PROFILE, ...overrides };
}

export function makePlanRecord(overrides: Partial<Plan> & Record<string, unknown> = {}): Plan {
  return planSchema.parse({ ...ownerPlan(), ...overrides });
}

export function makeActivityRecord(
  index: number,
  localDate: string,
  overrides: Partial<Activity> & Record<string, unknown> = {},
): Activity {
  return activitySchema.parse({
    ...envelope(),
    id: sid(30 + index),
    source: 'manual',
    startTime: `${localDate}T05:00:00.000Z`,
    localDate,
    distanceM: 20_000,
    movingTimeS: 7_200,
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

export function makeRunReviewRecord(
  index: number,
  sessionDate: string,
  overrides: Partial<RunReview> & Record<string, unknown> = {},
): RunReview {
  return runReviewSchema.parse({
    ...envelope(),
    id: sid(40 + index),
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

const PAIN_ENTRY: PainEntry = { area: 'knee', side: 'left', severity: 5, effect: 'none' };

/** One run review carrying a derived pain level (R08 fires on it). */
export function makePainReviewRecord(
  index: number,
  sessionDate: string,
  overrides: Partial<RunReview> & Record<string, unknown> = {},
): RunReview {
  const pain: PainEntry[] = [PAIN_ENTRY];

  return makeRunReviewRecord(index, sessionDate, {
    feltStrength: 3,
    rpe: 7,
    painLabel: 'pain',
    pain,
    painLevel: derivePainLevel(pain),
    ...overrides,
  });
}

export function makeStrengthSessionRecord(
  index: number,
  date: string,
  overrides: Partial<StrengthSession> & Record<string, unknown> = {},
): StrengthSession {
  return strengthSessionSchema.parse({
    ...envelope(),
    id: sid(50 + index),
    date,
    template: 'A',
    plannedSessionId: null,
    exercises: [],
    ...overrides,
  });
}

export function makeStrengthReviewRecord(
  index: number,
  date: string,
  overrides: Partial<StrengthReview> & Record<string, unknown> = {},
): StrengthReview {
  return strengthReviewSchema.parse({
    ...envelope(),
    id: sid(60 + index),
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

export function makeFollowUpRecord(
  index: number,
  date: string,
  strengthReviewId: string,
  overrides: Partial<NextDayFollowUp> & Record<string, unknown> = {},
): NextDayFollowUp {
  return nextDayFollowUpSchema.parse({
    ...envelope(),
    id: sid(70 + index),
    strengthReviewId,
    date,
    legSoreness: 1,
    ...overrides,
  });
}

export function makeAdviceRecord(
  index: number,
  overrides: Partial<Advice> & Record<string, unknown> = {},
): Advice {
  return adviceSchema.parse({
    ...envelope(),
    id: sid(1 + index),
    source: 'engine',
    ruleId: 'R14',
    severity: 'info',
    message: `QA advice message ${index}`,
    date: SEED_TIME.slice(0, 10),
    plannedSessionId: null,
    activityId: null,
    ...overrides,
  });
}

/** The week whose first mutable run session sits inside the 14-day horizon. */
export function mutableWeekNo(plan: Plan, today: string): number {
  const horizon = addLocalDays(today, 14);

  for (const week of plan.weeks) {
    const mutable = week.sessions.some(
      (session) => session.slot !== 'strength' && session.date > today && session.date <= horizon,
    );

    if (mutable) {
      return week.weekNo;
    }
  }

  throw new Error('QA fixture problem: the plan has no mutable run session inside the horizon');
}

export function makeProposedAdjustment(
  weekNo: number,
  overrides: Partial<Adjustment> & Record<string, unknown> = {},
): Adjustment {
  return adjustmentSchema.parse({
    ...envelope(),
    id: sid(80),
    type: 'reduce_volume',
    params: { pct: 10 },
    reason: 'QA reason: ease the next week by 10 percent',
    source: 'engine',
    ruleId: 'R01',
    status: 'proposed',
    targetWeekNo: weekNo,
    targetSessionId: null,
    appliedAt: null,
    ...overrides,
  });
}

/** An adjustment `validateAdjustment` rejects: `param_out_of_range` on `params.pct`. */
export function makeRejectedAdjustment(
  weekNo: number,
  overrides: Partial<Adjustment> & Record<string, unknown> = {},
): Adjustment {
  return makeProposedAdjustment(weekNo, {
    id: sid(81),
    params: { pct: 999 },
    reason: 'QA reason: an out-of-range volume cut',
    ...overrides,
  });
}

/** A strength-only proposal whose applied diff is empty (weights/sets only). */
export function makeStrengthAdjustment(
  weekNo: number,
  targetSessionId: string,
  overrides: Partial<Adjustment> & Record<string, unknown> = {},
): Adjustment {
  return makeProposedAdjustment(weekNo, {
    id: sid(82),
    type: 'strength_hold',
    params: { exerciseId: 'squat', weightKg: 50 },
    reason: 'QA reason: hold the squat load for one week',
    ruleId: 'R18',
    targetSessionId,
    ...overrides,
  });
}

/** The first planned session for a local date, sorted deterministically. */
export function sessionsOn(plan: Plan, localDate: string): PlannedSession[] {
  return plan.weeks
    .flatMap((week) => week.sessions)
    .filter((session) => session.date === localDate)
    .sort((left, right) => left.id.localeCompare(right.id));
}

/**
 * The first local date of the plan that carries a running session with at least
 * one target pace: "today" for the Home today-card acceptance tests.
 */
export function pickToday(plan: Plan): { date: string; sessions: PlannedSession[] } {
  const candidates = plan.weeks
    .flatMap((week) => week.sessions)
    .filter(
      (session) =>
        session.plannedDistanceM > 0 &&
        session.targets.some((target) => target.paceSecPerKm !== null),
    )
    .map((session) => session.date)
    .sort();

  for (const date of candidates) {
    const sessions = sessionsOn(plan, date);

    if (sessions.length > 0) {
      return { date, sessions };
    }
  }

  throw new Error('QA fixture problem: the plan has no running session with a target pace');
}

/** The first local date inside the plan that carries no session at all. */
export function pickEmptyDay(plan: Plan): string {
  const first = plan.weeks[0]?.startDate;

  if (first === undefined) {
    throw new Error('QA fixture problem: the plan has no weeks');
  }

  for (let offset = 0; offset < 14; offset += 1) {
    const date = addLocalDays(first, offset);

    if (sessionsOn(plan, date).length === 0) {
      return date;
    }
  }

  throw new Error('QA fixture problem: every day of the first two weeks carries a session');
}

/** The first strength session of the plan (for the weights/sets-only adjustment). */
export function firstStrengthSession(plan: Plan): PlannedSession {
  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      if (session.slot === 'strength') {
        return session;
      }
    }
  }

  throw new Error('QA fixture problem: the plan has no strength session');
}

export function formatPaceText(paceSecPerKm: number): string {
  return formatPace(paceSecPerKm);
}

export function formatDurationText(seconds: number): string {
  return formatDuration(seconds);
}

/* -------------------------------------------------------------------------- */
/* Stateful in-memory adapter                                                 */
/* -------------------------------------------------------------------------- */

export interface MemoryAdapterDouble {
  readonly adapter: StorageAdapter;
  readonly storage: Map<CollectionName, SyncableRecord[]>;
  readonly writes: { collection: CollectionName; record: SyncableRecord }[];
  readonly deletes: { collection: CollectionName; id: string }[];
  readonly reads: { collection: CollectionName; id?: string }[];
  readonly lists: { collection: CollectionName; query?: ListQuery }[];
  seed(collection: CollectionName, record: SyncableRecord): void;
  rows(collection: CollectionName): readonly SyncableRecord[];
  setFailWrite(predicate: ((collection: CollectionName) => boolean) | null): void;
  setLoadGate(gate: Promise<void> | null, fail?: boolean): void;
  emitChange(collection: CollectionName, id: string): void;
  subscriberCount(): number;
  writeCollections(): readonly CollectionName[];
}

/**
 * Stateful in-memory `StorageAdapter` double: writes are visible to a remount,
 * reads/lists can be gated or failed for loading/error/retry tests, `onChange`
 * subscribers are held for the observed-write tests, and every mutation/read is
 * recorded so a test can assert which collections were touched.
 */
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
      deletes.push({ collection: name, id });
      const rows = collection(name);
      const at = rows.findIndex((row) => row.id === id);
      if (at !== -1) rows.splice(at, 1);
    },
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: PLAN_NOW,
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

export interface SeedOwnerOptions {
  readonly plan?: Plan | null;
  readonly goal?: boolean;
  readonly profile?: boolean;
  readonly goalOverrides?: Record<string, unknown>;
  readonly profileOverrides?: Record<string, unknown>;
}

/** Seed the goal, the profile and the generated plan; returns the plan. */
export function seedOwnerState(adapter: MemoryAdapterDouble, options: SeedOwnerOptions = {}): Plan {
  if (options.goal !== false) {
    adapter.seed('profile', makeGoalRecord(options.goalOverrides ?? {}));
  }

  if (options.profile !== false) {
    adapter.seed('profile', makeProfileRecord(options.profileOverrides ?? {}));
  }

  const plan = options.plan === undefined ? ownerPlan() : options.plan;

  if (plan !== null) {
    adapter.seed('plans', plan);
  }

  return plan ?? ownerPlan();
}

/* -------------------------------------------------------------------------- */
/* Contract export loader (filename-agnostic)                                  */
/* -------------------------------------------------------------------------- */

const adviceModuleMap = import.meta.glob(
  [
    '../../../apps/web/src/advice/**/*.{ts,tsx}',
    '!../../../apps/web/src/advice/**/*.test.{ts,tsx}',
  ],
  { eager: true },
) as Record<string, Record<string, unknown>>;

export function adviceModulePaths(): readonly string[] {
  return Object.keys(adviceModuleMap).sort();
}

export function adviceExport<T = unknown>(name: string): T {
  for (const modulePath of adviceModulePaths()) {
    const module = adviceModuleMap[modulePath];

    if (module !== undefined && Object.prototype.hasOwnProperty.call(module, name)) {
      return module[name] as T;
    }
  }

  throw new Error(
    `F03 contract export "${name}" was not found in: ${
      adviceModulePaths().join(', ') || '(no advice modules loaded)'
    }`,
  );
}

export interface RunEngineResult {
  readonly advice: readonly Advice[];
  readonly adjustments: readonly Adjustment[];
  readonly skipped: number;
}

export type RunEngineFn = (
  services: AppServices,
  newActivity: Activity | null,
) => Promise<RunEngineResult>;

export type AcceptAdjustmentFn = (
  services: AppServices,
  adjustment: Adjustment,
) => Promise<
  | { readonly ok: true; readonly diff: { weeks: unknown[]; sessions: unknown[] } }
  | { readonly ok: false; readonly violations: readonly { code: string; message: string }[] }
>;

export type RejectAdjustmentFn = (services: AppServices, adjustment: Adjustment) => Promise<void>;

export type UndoLastAcceptedFn = (services: AppServices) => Promise<unknown>;

export interface EngineExports {
  readonly runEngine: RunEngineFn;
  readonly acceptAdjustment: AcceptAdjustmentFn;
  readonly rejectAdjustment: RejectAdjustmentFn;
  readonly undoLastAccepted: UndoLastAcceptedFn;
}

/** The five contracted F03 engine exports, resolved across `apps/web/src/advice/**`. */
export function engineExports(): EngineExports {
  return {
    runEngine: adviceExport<RunEngineFn>('runEngine'),
    acceptAdjustment: adviceExport<AcceptAdjustmentFn>('acceptAdjustment'),
    rejectAdjustment: adviceExport<RejectAdjustmentFn>('rejectAdjustment'),
    undoLastAccepted: adviceExport<UndoLastAcceptedFn>('undoLastAccepted'),
  };
}

/** The contract's `AcceptResult`/`UndoResult` type names, checked by the source pins. */
export const CONTRACT_EXPORTS = [
  'buildEvaluateContext',
  'runEngine',
  'acceptAdjustment',
  'rejectAdjustment',
  'undoLastAccepted',
] as const;
