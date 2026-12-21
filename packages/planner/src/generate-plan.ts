/**
 * Plan generation (F04, `COACH_APP_BUILD_PLAN_V2.md` §4.2, DR-50 A5-A8).
 *
 * `generatePlan` turns one validated template plus the owner profile, goal and current VDOT into
 * the whole `Plan` (§4.2 items 1-6): the weeks from `now` to the race week, the phase split with
 * the recovery weeks and the taper, the distances resolved from the progression under the +10 %
 * weekly rule, the paces resolved from the current VDOT and blended toward the goal, the sessions
 * and strength days placed on `weekPattern`, the template `tests` (plus the week-1 5K time trial
 * when the fitness estimate is stale), and the four §4.2 warnings.
 *
 * Every input is validated and fails closed with a `RangeError` naming the argument and the
 * received value (`typeof` first, so a hostile cast can never surface as a `TypeError`); the
 * inputs are never mutated. The finished document is validated with the shared `planSchema` before
 * it is returned, so a planner bug fails closed instead of producing an invalid `Plan`.
 *
 * Purity (AGENTS.md, DR-50 A8): the calendar date, the clock and every seed are parameters. The
 * input hash is an in-house FNV-1a over a canonical JSON string, and every ULID is seeded from that
 * hash, so identical inputs produce a byte-identical plan on any host — no clock read, no unseeded
 * randomness, no crypto, no I/O, no logging, no dynamic evaluation, no ambient `TZ`/locale read and
 * no `node:` module; the only imports are the two workspace packages and three relative modules.
 *
 * Units (AGENTS.md): meters, seconds and seconds per kilometer; `plannedDistanceM` is meters and
 * `plannedKm` is kilometers rounded half-up to 0.1. Distances are resolved internally in tenths of
 * a kilometer (integers) so the 0.1 km rounding rules compose exactly; only the final
 * `plannedDistanceM` / `plannedKm` conversion leaves integer arithmetic.
 *
 * Never a fitness formula: every VDOT, pace and volume-readiness number comes from
 * `@coach/fitness` (`vdotFromResult`, `equivalentTime`, `trainingPaces`, `volumeReadiness`,
 * `FITNESS_CONFIG`), and a model `RangeError` propagates untouched (no clamp — `B-03-03`,
 * `B-03-11`).
 */
import {
  FITNESS_CONFIG,
  equivalentTime,
  trainingPaces,
  vdotFromResult,
  volumeReadiness,
} from '@coach/fitness';
import type { TrainingPaces } from '@coach/fitness';
import {
  createUlid,
  isValidLocalDate,
  mondayOfWeek,
  planSchema,
  templateSchema,
  weeksBetween,
} from '@coach/shared';
import type {
  Plan,
  PlannedSession,
  PlannedTarget,
  PlanWeek,
  StrengthTemplate,
  Template,
  Weekday,
} from '@coach/shared';

import { PLANNER_LIMITS } from './config';
import { evaluateExpression, parseExpression } from './expression';
import type { ExpressionVariables } from './expression';
import { parsePaceToken } from './pace-token';
import type { PaceBase } from './pace-token';

/** How much the reported current VDOT can be trusted (§3.2, `selectBaselineVdot`). */
export interface VdotInfo {
  /** The current VDOT: a finite number greater than 0 (DR-37: unrounded). */
  currentVdot: number;
  /** `'measured'` for a fresh in-window result, `'stale'` for the fallback. */
  confidence: 'measured' | 'stale';
}

/**
 * The structural profile input (REQ-F04-1): a real `FitnessProfile` satisfies it without a cast
 * (the DR-37 / DR-16 structural-input precedent).
 */
export interface FitnessProfileLike {
  /** Longest run in the last 4 weeks, km. */
  longestRecentRunKm: number;
  /** Average weekly distance over the last 4 weeks, km. */
  avgWeeklyKm4w: number;
  /** Runs per week the athlete wants (one of the expression variables). */
  runsPerWeek: number;
  /** The athlete's run weekdays (the template's `weekPattern` decides the run slots). */
  runDays: readonly string[];
  /** The athlete's strength weekdays (`mon`..`sun`). */
  strengthDays: readonly string[];
}

/** The structural goal input (REQ-F04-1): a real `Goal` satisfies it without a cast. */
export interface GoalLike {
  /** Race distance in meters. */
  distance_m: number;
  /** Goal finish time in seconds. */
  time_s: number;
  /** Race date as a local calendar date `YYYY-MM-DD`. */
  raceDate: string;
}

/** The four §4.2 warning codes, in the deterministic report order. */
export type PlanWarningCode =
  'compressed_plan' | 'stale_fitness' | 'long_run_share_above_limit' | 'volume_ramp_unreachable';

/** One §4.2 warning: a fixed code, a fixed English message and an optional week reference. */
export interface PlanWarning {
  code: PlanWarningCode;
  message: string;
  weekNo?: number;
}

/** The `generatePlan` result (REQ-F04-1): the validated plan and its warnings, never merged. */
export interface GeneratePlanResult {
  plan: Plan;
  warnings: PlanWarning[];
}

/** The four §4.2 plan phase names. */
type PlanPhase = PlanWeek['phase'];

/** One template session as the template declares it. */
type TemplateSession = Template['sessions'][number];

/** One week's resolved run targets, in tenths of a kilometer. */
interface WeekTargets {
  readonly longTenths: number;
  readonly qualityTenths: number;
}

/** The distances one week actually delivered, in tenths of a kilometer (R-01, AC-F04-13). */
interface DeliveredDistances {
  /** The week's run volume in tenths: every run session, a fixed test distance included. */
  readonly plannedTenths: number;
  /** The template-derived long run in tenths (`templateSessionId !== null`). */
  readonly longTenths: number;
  /** The template-derived quality run in tenths (`templateSessionId !== null`). */
  readonly qualityTenths: number;
}

/** A delivered non-recovery week: the recovery base plus the targets it resolved. */
interface DeliveredWeek extends DeliveredDistances {
  readonly targets: WeekTargets;
}

/** The sessions of one week plus the volume facts the ramp and the warnings need. */
interface WeekBuild {
  readonly sessions: PlannedSession[];
  readonly targets: WeekTargets;
  readonly plannedTenths: number;
  readonly longTenths: number;
}

/** A memoized per-week pace source: one `trainingPaces` call and at most one race solve. */
interface PaceSource {
  basePace(base: PaceBase): number;
}

/** A template test resolved to its plan week (REQ-F04-9). */
interface ResolvedTest {
  readonly weekNo: number;
  readonly kind: string;
  readonly distanceM: number;
  readonly label: string;
}

/** Everything the week builder needs that does not change from week to week. */
interface BuildContext {
  readonly template: Template;
  readonly inputHash: string;
  readonly qualityDay: Weekday;
  readonly longDay: Weekday;
  readonly testsByWeek: ReadonlyMap<number, readonly ResolvedTest[]>;
  readonly strengthDays: readonly Weekday[];
  readonly goalDistanceM: number;
  readonly goalPace: number;
  readonly totalWeeks: number;
  readonly goalVdot: number;
  readonly currentVdot: number;
  readonly recoveryFactor: number;
}

/** One week's request: where it sits, its phase and its resolved distance targets. */
interface WeekRequest {
  readonly weekNo: number;
  readonly phase: PlanPhase;
  readonly phaseIndex: number;
  readonly startDate: string;
  readonly isRecovery: boolean;
  readonly targets: WeekTargets;
  /**
   * R-01 / AC-F04-13: the previous non-recovery week's delivered distances, present on a recovery
   * week that has one. A recovery week scales the template-derived part of **that** week rather than
   * re-deriving its own phase's slot targets.
   */
  readonly recoveryBase?: DeliveredDistances;
}

/** Days and calendar arithmetic: pure integer civil-calendar math (DR-44 C). */
const DAYS_PER_WEEK = 7;
const FEBRUARY = 2;
const DAYS_PER_COMMON_YEAR = 365;
const OLYMPIAD_YEARS = 4;
const CENTURY_YEARS = 100;
const LEAP_CYCLE_YEARS = 400;
const DAYS_PER_LEAP_CYCLE = 146_097;
const DAYS_IN_MONTH: readonly number[] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const DAYS_BEFORE_MONTH: readonly number[] = [
  0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334,
];

/** Unit conversion: distances resolve in tenths of a kilometer and are stored in meters. */
const METERS_PER_KM = 1_000;
const METERS_PER_TENTH_KM = 100;
const TENTHS_PER_KM = 10;
const MIN_TENTHS = 1;

/** Schema bounds of a `PlannedSession` / `PlannedTarget` / `PlanWeek` (DR-18). */
const MIN_PACE_SEC_PER_KM = 1;
const MAX_PACE_SEC_PER_KM = 3_600;
const MAX_TARGETS_PER_SESSION = 10;
const MAX_SESSIONS_PER_WEEK = 14;
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIBED_LENGTH = 120;

/** `maxWeeklyIncreasePct` is a percentage: one whole is this many. */
const PERCENT_SCALE = 100;

/** The `progress-<N>` bound the template grammar allows (`N` in `1..200`). */
const MAX_PROGRESS_OFFSET_KM = 200;
const PROGRESS_OFFSET_PREFIX = 'progress-';

/** The plan document this generator writes (REQ-F04-10). */
const PLAN_SCHEMA_VERSION = 1;
const PLAN_VERSION = 1;
const PLAN_INSTANT_SUFFIX = 'T00:00:00.000Z';

/** The three built-in strength templates, assigned by position (Appendix D). */
const STRENGTH_TEMPLATES: readonly StrengthTemplate[] = ['A', 'B', 'C'];

/** Monday-first weekday ids, the day index inside a week (`weekdaySchema`). */
const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

/** The non-taper phases a `PlanWeek` may carry; the taper is assigned last (REQ-F04-3). */
const BASE_PHASE: PlanPhase = 'base';
const TAPER_PHASE: PlanPhase = 'taper';

/** FNV-1a 32-bit, the in-house deterministic hash (DR-50 A8: no crypto import). */
const FNV_OFFSET_BASIS = 0x811c_9dc5;
const FNV_PRIME = 0x0100_0193;
const HASH_HEX_LENGTH = 8;
const HASH_LABEL = 'fnv1a32';
/** A 32-bit hash shifted left by 16 bits stays below the ULID 48-bit timestamp ceiling. */
const TIMESTAMP_SHIFT = 65_536;
const ULID_SEED_BYTES = 16;

/** A nominal long-run step, so the model's zero-divisor guard stays idle (`B-03-11`). */
const NOMINAL_LONG_RUN_STEP_KM = 1;

/** The `experienceMonths` fallback when the structural profile does not carry the field. */
const EXPERIENCE_MONTHS_FALLBACK = 0;

/** The stale-fitness 5K time trial (REQ-F04-9, Appendix A/B). */
const TIME_TRIAL_DISTANCE_M = 5_000;
const TIME_TRIAL_KIND = 'time_trial';
const TIME_TRIAL_TITLE = '5K time trial';
const FRACTION_PREFIX = 'fraction:';

/**
 * The fixed English warning messages (REQ-F04-11). No user text, no numbers and no template
 * strings: the same code always reads the same way.
 */
const WARNING_MESSAGES: Readonly<Record<PlanWarningCode, string>> = Object.freeze({
  compressed_plan:
    'Race closer than the template minimum weeks: the plan drops the earliest base weeks and still ' +
    'ends at the race week.',
  stale_fitness:
    'Fitness estimate is stale: week 1 carries a 5K time trial in place of the quality session.',
  long_run_share_above_limit:
    'Peak-week long run is a larger share of the weekly volume than the template allows, so the ' +
    'long-run ramp may exceed the weekly increase rule.',
  volume_ramp_unreachable:
    'The template peak cannot be reached inside the plan weeks at the weekly increase rule and ' +
    'long-run step.',
});

/**
 * Generates the whole plan for one template, profile, goal and current VDOT.
 *
 * Weeks (§4.2 item 1): the plan starts on the Monday of `now` (or the next Monday) and ends at the
 * race week; it is clamped to `weeks.min` / `weeks.max`, compressed (base weeks dropped first) with
 * a compressed-plan warning when the race is closer than `weeks.min`, and capped at `weeks.max`
 * beside the race week otherwise. Phases come from the template fractions (largest-remainder split,
 * deterministic), the last `taperWeeks` weeks are the taper, and every `recoveryWeekEvery`-th
 * non-taper week scales the previous non-recovery week's delivered template-derived run distance by
 * `recoveryWeekFactor` (a fixed test / time-trial distance is neither scaled nor re-introduced).
 * Distances grow from the progression start values toward the peaks under `maxWeeklyIncreasePct` (a
 * rise the cap forbids is achieved by holding or reducing the targets, down to the 0.1 km floor; only
 * the recovery-week return, the `allowLongRunShareAbove` flag and a template-declared fixed test
 * distance may exceed it). Paces resolve from the week's effective VDOT, which
 * is `currentVdot` blended linearly toward `goalVdot` and capped by
 * `FITNESS_CONFIG.realisticMaxRate`.
 *
 * @throws {RangeError} naming the argument and the received value for an invalid `template`,
 * `profile`, `goal`, `vdotInfo` or `now`, for a race before the first plan week, for a template
 * weekday or distance token outside its grammar, and for a resolved pace outside `[1, 3600]` s/km
 * (no clamp — `B-03-06`); a `RangeError` raised by `vdotFromResult` / `equivalentTime` /
 * `trainingPaces` / `volumeReadiness` propagates untouched (`B-03-03`, `B-03-11`), and a `Plan`
 * that fails `planSchema` fails closed.
 */
export function generatePlan(
  template: Template,
  profile: FitnessProfileLike,
  goal: GoalLike,
  vdotInfo: VdotInfo,
  now: string,
): GeneratePlanResult {
  const validTemplate = validateTemplate(template);
  const validProfile = validateProfile(profile);
  const validGoal = validateGoal(goal);
  const validVdotInfo = validateVdotInfo(vdotInfo);
  const validNow = validateNow(now);

  const inputHash = hashInputs(validTemplate, validProfile, validGoal, validVdotInfo, validNow);
  const currentVdot = validVdotInfo.currentVdot;
  const goalVdot = vdotFromResult(validGoal.distance_m, validGoal.time_s);
  const goalPace = roundHalfUp(validGoal.time_s / (validGoal.distance_m / METERS_PER_KM));

  // §4.2 item 1: the first Monday and the race week.
  const startMonday =
    weekdayIndexOf(validNow) === 0 ? validNow : addDays(mondayOfWeek(validNow), DAYS_PER_WEEK);
  const raceWeekMonday = mondayOfWeek(validGoal.raceDate);
  const availableWeeks = weeksBetween(startMonday, raceWeekMonday) + 1;
  if (availableWeeks < 1) {
    throw new RangeError(
      `Expected goal.raceDate to fall in or after the plan's first week ${startMonday}, ` +
        `received ${describeValue(validGoal.raceDate)}`,
    );
  }

  const templateWeeks = validTemplate.weeks;
  const totalWeeks =
    availableWeeks < templateWeeks.min
      ? availableWeeks
      : Math.min(availableWeeks, templateWeeks.max);
  const weekOneMonday = addDays(raceWeekMonday, -DAYS_PER_WEEK * (totalWeeks - 1));

  const constraints = validTemplate.constraints;
  const taperWeeks = Math.min(constraints.taperWeeks, totalWeeks);
  const phases = buildPhaseSchedule(validTemplate, totalWeeks, taperWeeks);
  const schedule = resolveProgression(validTemplate, profileVariables(validProfile));

  const warnings: PlanWarning[] = [];
  if (availableWeeks < templateWeeks.min) {
    warnings.push({
      code: 'compressed_plan',
      message: WARNING_MESSAGES.compressed_plan,
      weekNo: 1,
    });
  }

  const isStale = validVdotInfo.confidence === 'stale';
  if (isStale) {
    warnings.push({ code: 'stale_fitness', message: WARNING_MESSAGES.stale_fitness, weekNo: 1 });
  }

  const context: BuildContext = {
    template: validTemplate,
    inputHash,
    qualityDay: weekdayFromValue(validTemplate.weekPattern.quality, 'template.weekPattern.quality'),
    longDay: weekdayFromValue(validTemplate.weekPattern.long, 'template.weekPattern.long'),
    strengthDays: validProfile.strengthDays.map((day) => weekdayFromValue(day, 'strengthDays')),
    testsByWeek: resolveTests(validTemplate, totalWeeks, isStale),
    goalDistanceM: validGoal.distance_m,
    goalPace,
    totalWeeks,
    goalVdot,
    currentVdot,
    recoveryFactor: constraints.recoveryWeekFactor,
  };

  const phaseCounters = new Map<PlanPhase, number>();
  const weeks: PlanWeek[] = [];
  let previousNonRecovery: DeliveredWeek | null = null;

  for (let weekNo = 1; weekNo <= totalWeeks; weekNo += 1) {
    const phase = phases[weekNo - 1];
    const isRecovery = phase !== TAPER_PHASE && weekNo % constraints.recoveryWeekEvery === 0;
    const startDate = addDays(weekOneMonday, DAYS_PER_WEEK * (weekNo - 1));
    const phaseIndex = phaseCounters.get(phase) ?? 0;
    phaseCounters.set(phase, phaseIndex + 1);

    // A recovery week scales the previous non-recovery week's delivered template-derived run
    // distance at the recovery factor (R-01, §3.3, AC-F04-4 / AC-F04-13); without an earlier
    // non-recovery week it scales its own ramp targets.
    const request: WeekRequest = {
      weekNo,
      phase,
      phaseIndex,
      startDate,
      isRecovery,
      targets:
        isRecovery && previousNonRecovery !== null
          ? previousNonRecovery.targets
          : rampTargets(weekNo, schedule),
      recoveryBase: isRecovery && previousNonRecovery !== null ? previousNonRecovery : undefined,
    };

    let build = buildWeek(context, request);

    if (!isRecovery && previousNonRecovery !== null) {
      const capTenths =
        previousNonRecovery.plannedTenths * (1 + constraints.maxWeeklyIncreasePct / PERCENT_SCALE);
      const shareAllowed =
        build.plannedTenths > 0 &&
        build.longTenths / build.plannedTenths > constraints.allowLongRunShareAbove;

      if (!shareAllowed && build.plannedTenths > capTenths) {
        build = shrinkWeekToCap(context, capTenths, request);
      }
    }

    weeks.push({
      weekNo,
      phase,
      startDate,
      plannedKm: build.plannedTenths / TENTHS_PER_KM,
      isRecovery,
      sessions: build.sessions,
    });

    if (!isRecovery) {
      previousNonRecovery = {
        targets: build.targets,
        plannedTenths: build.plannedTenths,
        longTenths: templateDerivedTenths(build.sessions, 'long'),
        qualityTenths: templateDerivedTenths(build.sessions, 'quality'),
      };
    }
  }

  warnings.push(...volumeWarnings(validTemplate, validProfile, weeks, schedule, totalWeeks));

  const plan: Plan = {
    id: deterministicUlid(`${inputHash}|plan`),
    schemaVersion: PLAN_SCHEMA_VERSION,
    createdAt: `${validNow}${PLAN_INSTANT_SUFFIX}`,
    updatedAt: `${validNow}${PLAN_INSTANT_SUFFIX}`,
    deletedAt: null,
    templateId: validTemplate.id,
    version: PLAN_VERSION,
    inputHash,
    weeks,
  };

  return { plan: planSchema.parse(plan), warnings };
}

/* ---------------------------------------------------------------------------------------------
 * Input validation (REQ-F04-1): fail closed, name the argument, `typeof` first.
 * ------------------------------------------------------------------------------------------- */

function validateTemplate(value: Template): Template {
  assertRecord('template', value);
  const parsed = templateSchema.safeParse(value);
  if (!parsed.success) {
    throw new RangeError(
      `Expected template to be a valid Template document, received ${describeSchemaIssues(
        parsed.error,
      )}`,
    );
  }
  return parsed.data;
}

function validateProfile(value: FitnessProfileLike): FitnessProfileLike {
  assertRecord('profile', value);
  assertFiniteNonNegative('longestRecentRunKm', value.longestRecentRunKm);
  assertFiniteNonNegative('avgWeeklyKm4w', value.avgWeeklyKm4w);
  assertFiniteNonNegative('runsPerWeek', value.runsPerWeek);
  assertWeekdayList('strengthDays', value.strengthDays);
  return value;
}

function validateGoal(value: GoalLike): GoalLike {
  assertRecord('goal', value);
  assertPositiveFinite('distance_m', value.distance_m);
  assertPositiveFinite('time_s', value.time_s);
  if (!isValidLocalDate(value.raceDate)) {
    throw new RangeError(
      `Expected goal.raceDate to be a local calendar date as YYYY-MM-DD, ` +
        `received ${describeValue(value.raceDate)}`,
    );
  }
  return value;
}

function validateVdotInfo(value: VdotInfo): VdotInfo {
  assertRecord('vdotInfo', value);
  assertPositiveFinite('currentVdot', value.currentVdot);
  if (value.confidence !== 'measured' && value.confidence !== 'stale') {
    throw new RangeError(
      `Expected vdotInfo.confidence to be "measured" or "stale", ` +
        `received ${describeValue(value.confidence)}`,
    );
  }
  return value;
}

function validateNow(value: string): string {
  if (!isValidLocalDate(value)) {
    throw new RangeError(
      `Expected now to be a local calendar date as YYYY-MM-DD, received ${describeValue(value)}`,
    );
  }
  return value;
}

function assertRecord(name: string, value: unknown): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new RangeError(`Expected ${name} to be an object, received ${describeValue(value)}`);
  }
}

function assertFiniteNonNegative(name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError(
      `Expected ${name} to be a finite number that is zero or greater, ` +
        `received ${describeValue(value)}`,
    );
  }
}

function assertPositiveFinite(name: string, value: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `Expected ${name} to be a finite number greater than 0, received ${describeValue(value)}`,
    );
  }
}

function assertWeekdayList(name: string, value: readonly string[]): void {
  if (!Array.isArray(value)) {
    throw new RangeError(
      `Expected ${name} to be an array of weekday ids, received ${describeValue(value)}`,
    );
  }
  for (const day of value) {
    if (typeof day !== 'string' || weekdaysIndexOrNull(day) === null) {
      throw new RangeError(
        `Expected every ${name} entry to be a weekday id, received ${describeValue(day)}`,
      );
    }
  }
}

/** The runtime value of a hostile cast, rendered without echoing unbounded user text. */
function describeValue(value: unknown): string {
  if (value === null) {
    return 'null';
  }
  const type = typeof value;
  if (type === 'symbol') {
    return 'a symbol';
  }
  if (type === 'string') {
    return `a string "${truncateText(value as string)}"`;
  }
  if (type === 'number') {
    return `the number ${String(value)}`;
  }
  if (type === 'boolean') {
    return `the boolean ${String(value)}`;
  }
  if (type === 'undefined') {
    return 'undefined';
  }
  if (type === 'function') {
    return 'a function';
  }
  if (type === 'bigint') {
    return 'a bigint';
  }
  return Array.isArray(value) ? 'an array' : 'an object';
}

/** The first schema issue of a failed `safeParse`, bounded and control-character free. */
function describeSchemaIssues(error: {
  readonly issues: readonly { readonly path: readonly unknown[]; readonly message: string }[];
}): string {
  const first = error.issues[0];
  if (first === undefined) {
    return 'an invalid document';
  }
  const path = first.path.length === 0 ? '$' : first.path.map((part) => String(part)).join('.');
  return `${path} (${truncateText(first.message)})`;
}

/* ---------------------------------------------------------------------------------------------
 * Deterministic hashing and ULIDs (REQ-F04-10, DR-50 A8): no clock, no randomness, no crypto.
 * ------------------------------------------------------------------------------------------- */

function hashInputs(
  template: Template,
  profile: FitnessProfileLike,
  goal: GoalLike,
  vdotInfo: VdotInfo,
  now: string,
): string {
  const canonical = JSON.stringify({
    templateId: template.id,
    profile: {
      longestRecentRunKm: profile.longestRecentRunKm,
      avgWeeklyKm4w: profile.avgWeeklyKm4w,
      runsPerWeek: profile.runsPerWeek,
      runDays: [...profile.runDays],
      strengthDays: [...profile.strengthDays],
    },
    goal: { distance_m: goal.distance_m, time_s: goal.time_s, raceDate: goal.raceDate },
    vdotInfo: { currentVdot: vdotInfo.currentVdot, confidence: vdotInfo.confidence },
    now,
  });

  return `${HASH_LABEL}:${hashToHex(hashString(canonical))}`;
}

function hashToHex(hash: number): string {
  return hash.toString(16).padStart(HASH_HEX_LENGTH, '0');
}

/** FNV-1a over the UTF-16 code units of `text`, 32-bit, unsigned. */
function hashString(text: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    hash = Math.imul(hash ^ (code & 0xff), FNV_PRIME) >>> 0;
    hash = Math.imul(hash ^ (code >>> 8), FNV_PRIME) >>> 0;
  }
  return hash >>> 0;
}

/** Deterministic seed bytes derived from one material string (no unseeded randomness). */
function seedBytes(material: string, count: number): Uint8Array {
  const bytes = new Uint8Array(Math.max(count, ULID_SEED_BYTES));
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = hashString(`${material}#${index}`) >>> 24;
  }
  return bytes;
}

/** A deterministic canonical ULID derived from one material string (REQ-F04-10). */
function deterministicUlid(material: string): string {
  const nowMs = hashString(`${material}#time`) * TIMESTAMP_SHIFT;
  return createUlid(nowMs, (count) => seedBytes(material, count));
}

/* ---------------------------------------------------------------------------------------------
 * Calendar arithmetic (DR-44 C): pure integer civil-calendar math, no `Date`.
 * ------------------------------------------------------------------------------------------- */

function isLeapYear(year: number): boolean {
  const divisibleByFour = year % OLYMPIAD_YEARS === 0;
  const divisibleByHundred = year % CENTURY_YEARS === 0;
  const divisibleByFourHundred = year % LEAP_CYCLE_YEARS === 0;

  return divisibleByFour && (!divisibleByHundred || divisibleByFourHundred);
}

function daysInMonth(year: number, month: number): number {
  if (month === FEBRUARY) {
    return isLeapYear(year) ? DAYS_IN_MONTH[FEBRUARY - 1] + 1 : DAYS_IN_MONTH[FEBRUARY - 1];
  }
  return DAYS_IN_MONTH[month - 1];
}

function daysInYear(year: number): number {
  return isLeapYear(year) ? DAYS_PER_COMMON_YEAR + 1 : DAYS_PER_COMMON_YEAR;
}

function daysBeforeYear(year: number): number {
  const completeYears = year - 1;
  return (
    completeYears * DAYS_PER_COMMON_YEAR +
    Math.floor(completeYears / OLYMPIAD_YEARS) -
    Math.floor(completeYears / CENTURY_YEARS) +
    Math.floor(completeYears / LEAP_CYCLE_YEARS)
  );
}

/** Days since `0001-01-01` for a validated local calendar date. */
function dayNumberOf(localDate: string): number {
  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));

  return (
    daysBeforeYear(year) +
    DAYS_BEFORE_MONTH[month - 1] +
    (month > FEBRUARY && isLeapYear(year) ? 1 : 0) +
    (day - 1)
  );
}

/** The local calendar date `YYYY-MM-DD` of a count of days since `0001-01-01`. */
function localDateOfDayNumber(dayNumber: number): string {
  const cycles = Math.floor(dayNumber / DAYS_PER_LEAP_CYCLE);
  let remaining = dayNumber - cycles * DAYS_PER_LEAP_CYCLE;
  let year = 1 + cycles * LEAP_CYCLE_YEARS;

  while (remaining >= daysInYear(year)) {
    remaining -= daysInYear(year);
    year += 1;
  }

  let month = 1;
  while (remaining >= daysInMonth(year, month)) {
    remaining -= daysInMonth(year, month);
    month += 1;
  }

  return `${padNumber(year, 4)}-${padNumber(month, 2)}-${padNumber(remaining + 1, 2)}`;
}

function padNumber(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

/** The local date `days` days after `localDate` (negative values move backwards). */
function addDays(localDate: string, days: number): string {
  return localDateOfDayNumber(dayNumberOf(localDate) + days);
}

/** Monday-based weekday index inside the week (0 = Monday), derived from `mondayOfWeek`. */
function weekdayIndexOf(localDate: string): number {
  return dayNumberOf(localDate) - dayNumberOf(mondayOfWeek(localDate));
}

function weekdaysIndexOrNull(day: string): number | null {
  const index = WEEKDAYS.indexOf(day as Weekday);
  return index === -1 ? null : index;
}

/** The local date of `day` inside the week starting on `startDate` (Monday-based index). */
function dateOfDay(startDate: string, day: Weekday): string {
  return addDays(startDate, WEEKDAYS.indexOf(day));
}

/* ---------------------------------------------------------------------------------------------
 * Phases (REQ-F04-3)
 * ------------------------------------------------------------------------------------------- */

function isPlanPhase(name: string): name is PlanPhase {
  return PLANNER_LIMITS.planPhases.includes(name);
}

function weekdayFromValue(day: string, argument: string): Weekday {
  const index = weekdaysIndexOrNull(day);
  if (index === null) {
    throw new RangeError(`Expected ${argument} to be a weekday id, received ${describeValue(day)}`);
  }
  return WEEKDAYS[index];
}

/** The phase of every week, taper last (REQ-F04-3). */
function buildPhaseSchedule(
  template: Template,
  totalWeeks: number,
  taperWeeks: number,
): readonly PlanPhase[] {
  const remainingWeeks = Math.max(0, totalWeeks - taperWeeks);
  const declared: { phase: PlanPhase; fraction: number }[] = [];
  for (const candidate of template.phases) {
    if (candidate.name === TAPER_PHASE || !isPlanPhase(candidate.name)) {
      continue;
    }
    declared.push({ phase: candidate.name, fraction: Math.max(0, candidate.fraction) });
  }

  const counts = allocateWeeks(
    remainingWeeks,
    declared.map((entry) => entry.fraction),
  );

  const phases: PlanPhase[] = [];
  declared.forEach((entry, index) => {
    for (let count = 0; count < counts[index]; count += 1) {
      phases.push(entry.phase);
    }
  });
  // A template without a usable non-taper phase still gets its weeks, and the plan stays valid.
  while (phases.length < remainingWeeks) {
    phases.push(BASE_PHASE);
  }
  for (let count = 0; count < taperWeeks; count += 1) {
    phases.push(TAPER_PHASE);
  }
  return phases;
}

/**
 * Proportional allocation of `budget` weeks over `fractions` (largest remainder, deterministic).
 *
 * Every phase with a positive fraction gets at least one week when the budget allows it; a phase
 * with fraction `0` gets none. The counts always sum to `budget`.
 */
function allocateWeeks(budget: number, fractions: readonly number[]): readonly number[] {
  const counts = fractions.map(() => 0);
  if (budget <= 0 || fractions.length === 0) {
    return counts;
  }

  const total = fractions.reduce((sum, fraction) => sum + fraction, 0);
  if (!(total > 0)) {
    counts[0] = budget;
    return counts;
  }

  const quotas = fractions.map((fraction) => (budget * fraction) / total);
  let assigned = 0;
  quotas.forEach((quota, index) => {
    const whole = Math.floor(quota);
    counts[index] = whole;
    assigned += whole;
  });

  const remainders = quotas
    .map((quota, index) => ({ index, remainder: quota - Math.floor(quota) }))
    .sort((left, right) => right.remainder - left.remainder || left.index - right.index);

  let leftover = budget - assigned;
  for (const candidate of remainders) {
    if (leftover <= 0) {
      break;
    }
    counts[candidate.index] += 1;
    leftover -= 1;
  }

  const positive = fractions
    .map((fraction, index) => (fraction > 0 ? index : -1))
    .filter((index) => index >= 0);
  if (budget >= positive.length) {
    for (const index of positive) {
      if (counts[index] > 0) {
        continue;
      }
      const donor = counts.indexOf(Math.max(...counts));
      if (donor !== index && counts[donor] > 1) {
        counts[donor] -= 1;
        counts[index] += 1;
      }
    }
  }

  return counts;
}

/* ---------------------------------------------------------------------------------------------
 * Distances (REQ-F04-4): tenths of a kilometer, integers.
 * ------------------------------------------------------------------------------------------- */

/** The template's requested start values, peaks and steps, in tenths. */
interface ProgressionSchedule {
  readonly longStartTenths: number;
  readonly longPeakTenths: number;
  readonly longStepTenths: number;
  readonly qualityStartTenths: number;
  readonly qualityPeakTenths: number;
  readonly qualityStepTenths: number;
}

function resolveProgression(
  template: Template,
  variables: ExpressionVariables,
): ProgressionSchedule {
  const long = template.progression.long;
  const quality = template.progression.quality;
  const maxLongRunTenths = roundHalfUp(template.constraints.maxLongRunKm * TENTHS_PER_KM);

  return {
    longStartTenths: resolveStartTenths(long.startKm, variables),
    longPeakTenths: Math.max(
      MIN_TENTHS,
      Math.min(roundHalfUp(long.peakKm * TENTHS_PER_KM), maxLongRunTenths),
    ),
    longStepTenths: Math.max(0, roundHalfUp(long.stepKm * TENTHS_PER_KM)),
    qualityStartTenths: resolveStartTenths(quality.startKm, variables),
    qualityPeakTenths: Math.max(MIN_TENTHS, roundHalfUp(quality.peakKm * TENTHS_PER_KM)),
    qualityStepTenths: Math.max(0, roundHalfUp((quality.stepKm ?? 0) * TENTHS_PER_KM)),
  };
}

/** The week's ramped targets, before the recovery factor and the +10 % rule (REQ-F04-4). */
function rampTargets(weekNo: number, schedule: ProgressionSchedule): WeekTargets {
  return {
    longTenths: rampValue(
      schedule.longStartTenths,
      schedule.longStepTenths,
      schedule.longPeakTenths,
      weekNo,
    ),
    qualityTenths: rampValue(
      schedule.qualityStartTenths,
      schedule.qualityStepTenths,
      schedule.qualityPeakTenths,
      weekNo,
    ),
  };
}

/** `start + step × (weekNo - 1)`, held at `peak`; a `step` of 0 holds `start`. */
function rampValue(start: number, step: number, peak: number, weekNo: number): number {
  if (step <= 0) {
    return Math.max(MIN_TENTHS, start);
  }
  return Math.max(MIN_TENTHS, Math.min(peak, start + step * (weekNo - 1)));
}

/** A template `startKm`: a number, or the F02 expression evaluated over the profile variables. */
function resolveStartTenths(
  startKm: Template['progression']['long']['startKm'],
  variables: ExpressionVariables,
): number {
  if (typeof startKm === 'number') {
    if (!Number.isFinite(startKm) || startKm <= 0) {
      throw new RangeError(
        `Expected template.progression startKm to be a finite number greater than 0, ` +
          `received ${describeValue(startKm)}`,
      );
    }
    return Math.max(MIN_TENTHS, roundHalfUp(startKm * TENTHS_PER_KM));
  }

  const parsed = parseExpression(startKm);
  if (!parsed.ok) {
    throw new RangeError(
      `Expected template.progression startKm expression to parse, ` +
        `received ${describeValue(startKm)}`,
    );
  }

  const value = evaluateExpression(parsed.node, variables);
  if (!(value > 0)) {
    throw new RangeError(
      `Expected template.progression startKm expression to evaluate above 0 km, ` +
        `received the number ${String(value)}`,
    );
  }
  return Math.max(MIN_TENTHS, roundHalfUp(value * TENTHS_PER_KM));
}

/** The four expression variables; `experienceMonths` comes from the profile when it carries it. */
function profileVariables(profile: FitnessProfileLike): ExpressionVariables {
  return {
    longestRecentRunKm: profile.longestRecentRunKm,
    avgWeeklyKm4w: profile.avgWeeklyKm4w,
    runsPerWeek: profile.runsPerWeek,
    experienceMonths: readExperienceMonths(profile),
  };
}

/**
 * `FitnessProfileLike` is the contracted structural input and carries no `experienceMonths`, while
 * a real `FitnessProfile` does. Read it structurally so a template expression may use the fourth
 * variable, and fall back to `0` for a caller that supplies only the contracted fields.
 */
function readExperienceMonths(profile: FitnessProfileLike): number {
  const candidate: unknown = (
    profile as FitnessProfileLike & { readonly experienceMonths?: unknown }
  ).experienceMonths;

  return typeof candidate === 'number' && Number.isFinite(candidate) && candidate >= 0
    ? candidate
    : EXPERIENCE_MONTHS_FALLBACK;
}

/* ---------------------------------------------------------------------------------------------
 * Tests and paces
 * ------------------------------------------------------------------------------------------- */

/**
 * Every template test resolved to its plan week, plus the week-1 5K time trial for a stale estimate
 * (REQ-F04-9). A week number is clamped to the plan; a `fraction:<f>` week is
 * `max(1, min(totalWeeks, roundHalfUp(f × totalWeeks)))`.
 */
function resolveTests(
  template: Template,
  totalWeeks: number,
  isStale: boolean,
): ReadonlyMap<number, readonly ResolvedTest[]> {
  const byWeek = new Map<number, ResolvedTest[]>();
  const add = (test: ResolvedTest): void => {
    const existing = byWeek.get(test.weekNo);
    if (existing === undefined) {
      byWeek.set(test.weekNo, [test]);
    } else {
      existing.push(test);
    }
  };

  if (isStale) {
    add({
      weekNo: 1,
      kind: TIME_TRIAL_KIND,
      distanceM: TIME_TRIAL_DISTANCE_M,
      label: TIME_TRIAL_TITLE,
    });
  }

  for (const test of template.tests ?? []) {
    add({
      weekNo: resolveTestWeek(test.week, totalWeeks),
      kind: test.kind,
      distanceM: test.distance_m,
      label: test.label,
    });
  }

  return byWeek;
}

function resolveTestWeek(week: number | string, totalWeeks: number): number {
  if (typeof week === 'number') {
    return Math.max(1, Math.min(totalWeeks, Math.round(week)));
  }

  if (!week.startsWith(FRACTION_PREFIX)) {
    throw new RangeError(
      `Expected a template test week to be an integer or a "${FRACTION_PREFIX}<f>" string, ` +
        `received ${describeValue(week)}`,
    );
  }

  const fraction = Number(week.slice(FRACTION_PREFIX.length));
  if (!Number.isFinite(fraction) || fraction < 0) {
    throw new RangeError(
      `Expected a template test week fraction to be a finite number from 0 to 1, ` +
        `received ${describeValue(week)}`,
    );
  }

  return Math.max(1, Math.min(totalWeeks, roundHalfUp(fraction * totalWeeks)));
}

function createPaceSource(vdot: number, goalPace: number, targetDistanceM: number): PaceSource {
  let training: TrainingPaces | null = null;
  let race: number | null = null;

  return {
    basePace(base: PaceBase): number {
      if (base === 'goal') {
        return goalPace;
      }
      if (base === 'current_race') {
        if (race === null) {
          race = roundHalfUp(
            equivalentTime(vdot, targetDistanceM) / (targetDistanceM / METERS_PER_KM),
          );
        }
        return race;
      }
      if (training === null) {
        training = trainingPaces(vdot);
      }
      switch (base) {
        case 'easy_slow':
          return training.easySlow;
        case 'easy_fast':
          return training.easyFast;
        case 'marathon':
          return training.marathon;
        case 'threshold':
          return training.threshold;
        case 'interval':
          return training.interval;
        default:
          return training.repetition;
      }
    },
  };
}

/** REQ-F04-7: the week's effective VDOT — linear blend toward the goal, capped by the model. */
function effectiveVdot(
  currentVdot: number,
  goalVdot: number,
  weekNo: number,
  totalWeeks: number,
): number {
  if (!(goalVdot > currentVdot)) {
    return currentVdot;
  }

  const span = Math.max(1, totalWeeks - 1);
  const targetLine = currentVdot + ((goalVdot - currentVdot) * (weekNo - 1)) / span;
  const cap = currentVdot + FITNESS_CONFIG.realisticMaxRate * (weekNo - 1);
  return Math.min(targetLine, cap);
}

/** Resolves one `<token>[+-<N>s]` label to an integer s/km in `[1, 3600]` (REQ-F04-6). */
function resolveTokenPace(label: string, paceSource: PaceSource): number {
  const token = parsePaceToken(label);
  if (token === null) {
    throw new RangeError(
      `Expected a template pace token to parse as <token>[+-<N>s], ` +
        `received ${describeValue(label)}`,
    );
  }

  const pace = paceSource.basePace(token.base) + token.offsetSeconds;
  if (!Number.isInteger(pace) || pace < MIN_PACE_SEC_PER_KM || pace > MAX_PACE_SEC_PER_KM) {
    throw new RangeError(
      `Expected the resolved pace for token "${truncateText(label)}" to be an integer from ` +
        `${MIN_PACE_SEC_PER_KM} to ${MAX_PACE_SEC_PER_KM} s/km, received the number ${String(pace)}`,
    );
  }
  return pace;
}

/** One `PlannedTarget` per distinct pace token string, declaration order, at most ten. */
function resolveTargets(session: TemplateSession, paceSource: PaceSource): PlannedTarget[] {
  const targets: PlannedTarget[] = [];
  const seen = new Set<string>();

  for (const segment of session.segments) {
    const label = segment.pace;
    if (label === undefined || seen.has(label)) {
      continue;
    }
    seen.add(label);
    targets.push({ label, paceSecPerKm: resolveTokenPace(label, paceSource) });
    if (targets.length === MAX_TARGETS_PER_SESSION) {
      break;
    }
  }

  return targets;
}

/* ---------------------------------------------------------------------------------------------
 * Segments and sessions (REQ-F04-4, REQ-F04-8)
 * ------------------------------------------------------------------------------------------- */

/**
 * The distance of every segment of one session, in tenths (REQ-F04-4).
 *
 * A numeric `distanceKm` is fixed; `progress` fills the slot target beside the fixed segments;
 * `progress-<N>` is `max(0.1, target - N)`; `fill` is the remainder after the fixed segments — so a
 * session that uses a token distance resolves to its week's slot target.
 */
function resolveSegments(
  segments: TemplateSession['segments'],
  targetTenths: number,
): readonly number[] {
  const fixed = segments.map((segment) =>
    typeof segment.distanceKm === 'number'
      ? Math.max(0, roundHalfUp(segment.distanceKm * TENTHS_PER_KM))
      : 0,
  );
  const fixedTotal = fixed.reduce((sum, tenths) => sum + tenths, 0);

  return segments.map((segment, index) => {
    const distanceKm = segment.distanceKm;
    if (distanceKm === undefined) {
      return 0;
    }
    if (typeof distanceKm === 'number') {
      return fixed[index];
    }
    if (distanceKm === 'progress' || distanceKm === 'fill') {
      return Math.max(MIN_TENTHS, targetTenths - fixedTotal);
    }

    const offset = parseProgressOffset(distanceKm);
    if (offset === null) {
      throw new RangeError(
        `Expected a template session segment distanceKm to be a number, "fill", "progress" or ` +
          `"progress-<N>", received ${describeValue(distanceKm)}`,
      );
    }
    return Math.max(MIN_TENTHS, targetTenths - offset * TENTHS_PER_KM);
  });
}

/** `progress-<N>` with `N` in `1..200` (`PLANNER_LIMITS.distanceTokens`, REQ-F04-4). */
function parseProgressOffset(token: string): number | null {
  if (!token.startsWith(PROGRESS_OFFSET_PREFIX)) {
    return null;
  }
  const digits = token.slice(PROGRESS_OFFSET_PREFIX.length);
  if (!/^\d{1,3}$/.test(digits)) {
    return null;
  }
  const offset = Number(digits);
  return offset >= 1 && offset <= MAX_PROGRESS_OFFSET_KM ? offset : null;
}

/** A recovery distance: `recoveryWeekFactor` of the base, 0.1 km floor, tenths half-up. */
function scaleTenths(tenths: number, factor: number): number {
  if (tenths <= 0) {
    return 0;
  }
  return Math.max(MIN_TENTHS, roundHalfUp(tenths * factor));
}

/** The session's resolved distance in tenths, after the recovery factor (REQ-F04-3). */
function sessionTenths(
  session: TemplateSession,
  targetTenths: number,
  isRecovery: boolean,
  factor: number,
): number {
  const segments = resolveSegments(session.segments, targetTenths);
  const scaled = isRecovery ? segments.map((tenths) => scaleTenths(tenths, factor)) : segments;
  return scaled.reduce((sum, tenths) => sum + tenths, 0);
}

/**
 * R-01 / AC-F04-13: the distances a recovery week carries, in tenths.
 *
 * The scale base is the previous non-recovery week's **delivered** template-derived run distance
 * (`templateSessionId !== null`, `DeliveredDistances`): a fixed test / time-trial distance is never
 * scaled and a slot that week did not deliver as a template session is never re-introduced on top of
 * the scale. Each slot starts at its own scaled distance and the residual then goes — in 100 m
 * steps — to the week's last template session (the long run, falling back to the quality run once
 * the long run sits on the 0.1 km floor), so the week's template-derived total is
 * `roundHalfUp(base × recoveryWeekFactor)` and the per-segment rounding cannot accumulate.
 *
 * When the 0.1 km floors alone exceed the scaled target (a very small base or a very small factor)
 * the floors win: no run session is ever resolved below `MIN_TENTHS`, and the caller's own
 * tolerance (`RECOVERY_ROUNDING_SLACK`-style checks) is measured against the floors.
 */
function allocateRecoveryDistances(
  base: DeliveredDistances,
  factor: number,
  carried: { readonly long: boolean; readonly quality: boolean },
): WeekTargets {
  const scalableTenths = base.longTenths + base.qualityTenths;
  const targetTenths = Math.max(MIN_TENTHS, roundHalfUp(scalableTenths * factor));

  let longTenths = carried.long ? Math.max(MIN_TENTHS, scaleTenths(base.longTenths, factor)) : 0;
  let qualityTenths = carried.quality
    ? Math.max(MIN_TENTHS, scaleTenths(base.qualityTenths, factor))
    : 0;

  let residual = targetTenths - (longTenths + qualityTenths);
  if (carried.long) {
    const longShift = shiftWithinFloor(longTenths, residual);
    longTenths += longShift;
    residual -= longShift;
  }
  if (carried.quality) {
    qualityTenths += shiftWithinFloor(qualityTenths, residual);
  }

  return { longTenths, qualityTenths };
}

/** The part of `delta` a distance can take while staying at or above the 0.1 km floor. */
function shiftWithinFloor(tenths: number, delta: number): number {
  if (delta >= 0) {
    return delta;
  }
  return Math.max(delta, MIN_TENTHS - tenths);
}

/** The tenths one slot of a week delivered from a template session (`templateSessionId` set). */
function templateDerivedTenths(
  sessions: readonly PlannedSession[],
  slot: 'long' | 'quality',
): number {
  return sessions.reduce((sum, session) => {
    if (session.slot !== slot || session.templateSessionId === null) {
      return sum;
    }
    return sum + session.plannedDistanceM / METERS_PER_TENTH_KM;
  }, 0);
}

/** The sessions of one week (REQ-F04-8, REQ-F04-9). */
function buildWeek(context: BuildContext, request: WeekRequest): WeekBuild {
  const paceSource = createPaceSource(
    effectiveVdot(context.currentVdot, context.goalVdot, request.weekNo, context.totalWeeks),
    context.goalPace,
    context.template.target.distance_m,
  );
  const sessions: PlannedSession[] = [];
  let longTenths = 0;

  const weekTests = context.testsByWeek.get(request.weekNo) ?? [];
  const qualitySession = pickTemplateSession(
    context.template,
    request.phase,
    'quality',
    request.phaseIndex,
  );
  const longSession = pickTemplateSession(
    context.template,
    request.phase,
    'long',
    request.phaseIndex,
  );

  // R-01 / AC-F04-13: a recovery week scales the previous non-recovery week's delivered
  // template-derived run distance, so a test/time-trial slot is neither scaled nor re-introduced.
  const recoveryTargets =
    request.isRecovery && request.recoveryBase !== undefined
      ? allocateRecoveryDistances(request.recoveryBase, context.recoveryFactor, {
          long: longSession !== null,
          quality: qualitySession !== null && weekTests.length === 0,
        })
      : null;

  // REQ-F04-9: a week whose quality day carries a test or the 5K time trial drops the session.
  if (qualitySession !== null && weekTests.length === 0) {
    sessions.push(
      createRunSession(context, {
        templateSession: qualitySession,
        weekNo: request.weekNo,
        day: context.qualityDay,
        startDate: request.startDate,
        slot: 'quality',
        targetTenths: request.targets.qualityTenths,
        distanceTenths: recoveryTargets?.qualityTenths,
        isRecovery: request.isRecovery,
        paceSource,
      }),
    );
  }

  if (longSession !== null) {
    const longRun = createRunSession(context, {
      templateSession: longSession,
      weekNo: request.weekNo,
      day: context.longDay,
      startDate: request.startDate,
      slot: 'long',
      targetTenths: request.targets.longTenths,
      distanceTenths: recoveryTargets?.longTenths,
      isRecovery: request.isRecovery,
      paceSource,
    });
    longTenths = longRun.plannedDistanceM / METERS_PER_TENTH_KM;
    sessions.push(longRun);
  }

  for (const test of weekTests) {
    sessions.push(
      createTestSession(context, {
        test,
        weekNo: request.weekNo,
        day: context.qualityDay,
        startDate: request.startDate,
        paceSource,
      }),
    );
  }

  // REQ-F04-9: the shared schema bounds a week at 14 sessions; the rest are not added.
  const bounded = sessions.slice(0, MAX_SESSIONS_PER_WEEK);
  const takenDays = new Set(bounded.map((session) => session.day));
  for (const strength of createStrengthSessions(context, {
    weekNo: request.weekNo,
    startDate: request.startDate,
    takenDays,
  })) {
    if (bounded.length >= MAX_SESSIONS_PER_WEEK) {
      break;
    }
    bounded.push(strength);
  }

  return {
    sessions: bounded,
    targets: request.targets,
    plannedTenths: plannedTenthsOf(bounded),
    longTenths,
  };
}

/**
 * The +10 % rule (REQ-F04-5): reduce the long-run target, then the quality target, by 0.1 km until
 * the week's volume fits the cap, and **stop as soon as it fits**. A rise the template's step asks
 * for but the cap forbids is therefore achieved by holding or reducing the targets, never by
 * exceeding the cap.
 *
 * The shrink runs down to the 0.1 km floor (R-02, AC-F04-14): the "the floor still exceeds the cap,
 * so keep the template targets" fall-back is gone, so a template-declared fixed test distance no
 * longer lets the planner add volume of its own beside it — the 26 km test week resolves to
 * `26.0 + 0.1 = 26.1` km. When the floor build still exceeds the cap, the remaining volume can then
 * only come from that fixed distance, and the caller's exception (c) bounds the remainder
 * (`REQ-F04-5` (c1)) and the overshoot (`REQ-F04-5` (c2)).
 *
 * One class is deliberately excluded: a template session whose **own fixed segments** keep its
 * distance above the 0.1 km floor (e.g. `progress-4` beside a fixed 4 km marathon finish — the
 * minimum distance is 4.1 km, not 0.1 km). There the 0.1 km floor is unreachable by any target
 * adjustment, the template itself authors the volume, and the template's targets are kept; the week
 * still satisfies (c1) and (c2) because its planner-chosen volume is that floor build's. Both cases
 * are reachable only with a template whose declared test distance already exceeds the cap.
 */
function shrinkWeekToCap(
  context: BuildContext,
  capTenths: number,
  request: WeekRequest,
): WeekBuild {
  let targets = request.targets;
  let build = buildWeek(context, { ...request, targets });

  while (
    build.plannedTenths > capTenths &&
    (targets.longTenths > MIN_TENTHS || targets.qualityTenths > MIN_TENTHS)
  ) {
    targets =
      targets.longTenths > MIN_TENTHS
        ? { ...targets, longTenths: targets.longTenths - 1 }
        : { ...targets, qualityTenths: Math.max(MIN_TENTHS, targets.qualityTenths - 1) };
    build = buildWeek(context, { ...request, targets });
  }

  if (build.plannedTenths <= capTenths || everyRunSessionAtFloor(build.sessions)) {
    return build;
  }

  return buildWeek(context, request);
}

/** True when every template-derived run session sits exactly on the 0.1 km floor. */
function everyRunSessionAtFloor(sessions: readonly PlannedSession[]): boolean {
  const floorM = MIN_TENTHS * METERS_PER_TENTH_KM;
  const templateSessions = sessions.filter((session) => session.templateSessionId !== null);

  return (
    templateSessions.length > 0 &&
    templateSessions.every((session) => session.plannedDistanceM === floorM)
  );
}

/** One template session matching the slot and phase, chosen cyclically within the phase. */
function pickTemplateSession(
  template: Template,
  phase: PlanPhase,
  slot: 'quality' | 'long',
  phaseIndex: number,
): TemplateSession | null {
  const matching = template.sessions.filter(
    (session) => session.slot === slot && session.phase === phase,
  );
  if (matching.length === 0) {
    return null;
  }
  return matching[phaseIndex % matching.length] ?? null;
}

interface RunSessionInput {
  readonly templateSession: TemplateSession;
  readonly weekNo: number;
  readonly day: Weekday;
  readonly startDate: string;
  readonly slot: 'quality' | 'long';
  readonly targetTenths: number;
  /** R-01: the recovery week's resolved distance, which replaces the segment resolution. */
  readonly distanceTenths?: number;
  readonly isRecovery: boolean;
  readonly paceSource: PaceSource;
}

function createRunSession(context: BuildContext, input: RunSessionInput): PlannedSession {
  const tenths =
    input.distanceTenths ??
    sessionTenths(
      input.templateSession,
      input.targetTenths,
      input.isRecovery,
      context.recoveryFactor,
    );

  return {
    id: deterministicUlid(`${context.inputHash}|${input.weekNo}|${input.day}|${input.slot}|0`),
    weekNo: input.weekNo,
    day: input.day,
    date: dateOfDay(input.startDate, input.day),
    slot: input.slot,
    kind: input.templateSession.kind,
    title: buildRunTitle(input.templateSession.kind, tenths),
    plannedDistanceM: tenths * METERS_PER_TENTH_KM,
    targets: resolveTargets(input.templateSession, input.paceSource),
    strengthTemplate: null,
    templateSessionId: input.templateSession.id,
  };
}

interface TestSessionInput {
  readonly test: ResolvedTest;
  readonly weekNo: number;
  readonly day: Weekday;
  readonly startDate: string;
  readonly paceSource: PaceSource;
}

function createTestSession(context: BuildContext, input: TestSessionInput): PlannedSession {
  const label = input.test.distanceM === context.goalDistanceM ? 'goal' : 'current_race';

  return {
    id: deterministicUlid(`${context.inputHash}|${input.weekNo}|${input.day}|quality|0`),
    weekNo: input.weekNo,
    day: input.day,
    date: dateOfDay(input.startDate, input.day),
    slot: 'quality',
    kind: input.test.kind,
    title: truncateText(input.test.label, MAX_TITLE_LENGTH),
    plannedDistanceM: input.test.distanceM,
    targets: [{ label, paceSecPerKm: resolveTokenPace(label, input.paceSource) }],
    strengthTemplate: null,
    templateSessionId: null,
  };
}

interface StrengthSessionInput {
  readonly weekNo: number;
  readonly startDate: string;
  readonly takenDays: ReadonlySet<Weekday>;
}

function createStrengthSessions(
  context: BuildContext,
  input: StrengthSessionInput,
): readonly PlannedSession[] {
  const sessions: PlannedSession[] = [];

  context.strengthDays.forEach((day, position) => {
    if (input.takenDays.has(day)) {
      return;
    }
    const template = STRENGTH_TEMPLATES[position % STRENGTH_TEMPLATES.length];
    sessions.push({
      id: deterministicUlid(`${context.inputHash}|${input.weekNo}|${day}|strength|0`),
      weekNo: input.weekNo,
      day,
      date: dateOfDay(input.startDate, day),
      slot: 'strength',
      kind: 'strength',
      title: `Strength ${template}`,
      plannedDistanceM: 0,
      targets: [],
      strengthTemplate: template,
      templateSessionId: null,
    });
  });

  return sessions;
}

/** The week volume: the run sessions' meters over 1000, rounded half-up to 0.1 km. */
function plannedTenthsOf(sessions: readonly PlannedSession[]): number {
  const meters = sessions
    .filter((session) => session.slot !== 'strength')
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);

  return Math.floor(meters / METERS_PER_TENTH_KM + 0.5);
}

/** `"<kind> <km> km"`: a fixed English label with no user text (REQ-F04-8). */
function buildRunTitle(kind: string, tenths: number): string {
  return truncateText(`${kind} ${formatTenthsKm(tenths)} km`, MAX_TITLE_LENGTH);
}

/** `13` for a whole kilometer, `12.7` for a tenth (the plan's own 0.1 km resolution). */
function formatTenthsKm(tenths: number): string {
  const whole = Math.floor(tenths / TENTHS_PER_KM);
  const fraction = tenths - whole * TENTHS_PER_KM;
  return fraction === 0 ? String(whole) : `${whole}.${fraction}`;
}

/* ---------------------------------------------------------------------------------------------
 * Warnings (REQ-F04-11, DR-50 A7 / B-03-11)
 * ------------------------------------------------------------------------------------------- */

function volumeWarnings(
  template: Template,
  profile: FitnessProfileLike,
  weeks: readonly PlanWeek[],
  schedule: ProgressionSchedule,
  totalWeeks: number,
): readonly PlanWarning[] {
  const constraints = template.constraints;
  const firstWeek = weeks[0];
  const firstWeekKm = firstWeek === undefined ? 0 : firstWeek.plannedKm;
  const peakWeeklyKm = weeks.reduce((peak, week) => Math.max(peak, week.plannedKm), 0);
  const peakLongRunKm = weeks.reduce((peak, week) => Math.max(peak, longRunKmOf(week)), 0);

  const longRiseRequired = schedule.longPeakTenths > schedule.longStartTenths;
  const anyRiseRequired =
    longRiseRequired ||
    schedule.qualityPeakTenths > schedule.qualityStartTenths ||
    peakWeeklyKm > firstWeekKm;

  // DR-50 A7 / AC-F04-9: a zero rate or a held long run is reported without calling the model, so
  // a fail-closed model guard can never fire on a plan the planner itself built.
  if (
    (constraints.maxWeeklyIncreasePct === 0 && anyRiseRequired) ||
    (schedule.longStepTenths === 0 && longRiseRequired)
  ) {
    return [{ code: 'volume_ramp_unreachable', message: WARNING_MESSAGES.volume_ramp_unreachable }];
  }
  if (peakWeeklyKm <= 0 || peakLongRunKm <= 0) {
    return [];
  }

  const readiness = volumeReadiness(
    {
      // AC-F04-9 / B-03-11: never a degenerate average for a brand-new runner.
      avgWeeklyKm4w: Math.max(profile.avgWeeklyKm4w, firstWeekKm),
      longestRecentRunKm: profile.longestRecentRunKm,
    },
    {
      maxWeeklyIncreasePct: constraints.maxWeeklyIncreasePct,
      allowLongRunShareAbove: constraints.allowLongRunShareAbove,
      maxLongRunKm: constraints.maxLongRunKm,
      peakWeeklyKm,
      peakLongRunKm,
      // A held long run keeps the model's zero-divisor guard idle; the zero-step case is reported
      // above, so the nominal step never invents a reachable ramp.
      longRunStepKm:
        schedule.longStepTenths > 0
          ? schedule.longStepTenths / TENTHS_PER_KM
          : NOMINAL_LONG_RUN_STEP_KM,
    },
    totalWeeks,
  );

  const warnings: PlanWarning[] = [];
  if (readiness.longRunShareExceedsLimit) {
    warnings.push({
      code: 'long_run_share_above_limit',
      message: WARNING_MESSAGES.long_run_share_above_limit,
      weekNo: peakLongRunWeekNo(weeks),
    });
  }
  if (readiness.volumeMissingWeeks > 0 || readiness.longRunMissingWeeks > 0) {
    warnings.push({
      code: 'volume_ramp_unreachable',
      message: WARNING_MESSAGES.volume_ramp_unreachable,
    });
  }

  return warnings;
}

/** The first week that carries the plan's peak long run — where the share is measured. */
function peakLongRunWeekNo(weeks: readonly PlanWeek[]): number {
  let peakIndex = 0;
  weeks.forEach((week, index) => {
    if (longRunKmOf(week) > longRunKmOf(weeks[peakIndex])) {
      peakIndex = index;
    }
  });
  return weeks[peakIndex]?.weekNo ?? 1;
}

function longRunKmOf(week: PlanWeek): number {
  const meters = week.sessions
    .filter((session) => session.slot === 'long')
    .reduce((sum, session) => sum + session.plannedDistanceM, 0);

  return meters / METERS_PER_KM;
}

/* ---------------------------------------------------------------------------------------------
 * Numeric helpers
 * ------------------------------------------------------------------------------------------- */

/** Round half-up to a whole number; every argument here is positive. */
function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

/** Truncate to `limit` characters (default `MAX_DESCRIBED_LENGTH`), control characters masked. */
function truncateText(text: string, limit: number = MAX_DESCRIBED_LENGTH): string {
  let cleaned = '';
  for (const character of text) {
    const code = character.codePointAt(0);
    cleaned += code === undefined || code < 0x20 || code === 0x7f ? '?' : character;
    if (cleaned.length >= limit) {
      break;
    }
  }
  return cleaned;
}
