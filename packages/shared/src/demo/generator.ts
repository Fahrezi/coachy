/**
 * Deterministic seeded demo dataset for the Appendix A runner (F01).
 *
 * `generateDemoData({ seed, startDate, weeks })` builds the M1 demo history in one pure pass:
 * the Appendix A profile and goal, metric settings in Asia/Jakarta, a 12-week or 104-week plan
 * (Saturday quality, Sunday long run, Strength A/B/C on Mon/Wed/Thu, every fourth week a
 * recovery week at about 70% of the previous week's planned volume) and the matching records:
 * activities with 2-4 laps, run reviews, strength sessions/reviews, next-day follow-ups and one
 * weekly review per week. No advice and no adjustments are produced here; the app's own rule
 * engine evaluates the loaded history.
 *
 * The 12-week dataset is laid out week by week so every roadmap and review-spec scenario is
 * reachable through the real thresholds of the rule modules and `REVIEW_CONFIG` (read, never
 * guessed):
 *
 * - Weeks 1-2: clean normal block. All sessions done, mid RPE (5-6), green readiness, no pain,
 *   no challenge, no skip; easy runs sit below the easy-HR ceiling and inside the easy pace range.
 * - Week 3: low-strength, high-RPE week (felt strength 1-2, RPE 8-9 on both run reviews).
 * - Week 4: recovery week at 70% of week 3, the second low-strength high-RPE week (recovery
 *   volume, still low feel and high RPE).
 * - Week 5: left-calf niggle on the slow Saturday quality run (severity 3, tightness, changed
 *   form) and the first Thursday strength-with-soreness conflict.
 * - Week 6: second slow quality run, the 18 km fast Sunday long run: R01 volume jump at the
 *   week-6 boundary, R05/R13 slow-quality pair, R06 easy/long too fast, R09 fueling threshold.
 * - Week 7: both runs missed (no activity, no review): R02 missed quality and R03 missed long
 *   are reachable at the week-7/week-8 boundary.
 * - Week 8: recovery week (70% of week 7); 5K time trial on Saturday stopped early with a left-calf
 *   pain entry (severity 5, sharp, stopped), reaching R08/R11/R15; a follow-up follows the next
 *   week; the second Thursday strength conflict sits 48 h before the Saturday time trial.
 * - Week 9: easy run and skipped Sunday long run (completion reason `time`); Monday strength with
 *   next-day calf soreness 2 follows the week-8 pain.
 * - Week 10: Saturday easy run shortened for time (completion reason `time`), hot Sunday long run
 *   with `heat_humidity` + `stomach` challenges.
 * - Week 11 (peak): Saturday quality skipped for time, hot 19 km Sunday long run with
 *   `heat_humidity` + `stomach`, low felt strength (1) and high RPE (9); Thursday strength conflict
 *   with soreness 2.
 * - Week 12 (recovery, 70% of week 11): low felt strength (2) and high RPE (8) on the hot easy and
 *   long runs with `heat_humidity` + `stomach`; back-squat overreach (hours) on weeks 11-12 gives
 *   R20. The last six run reviews hold `heat_humidity` + `stomach` on four of them (R16), the same
 *   skip reason on three sessions in four weeks (R17), R18/R19 in the clean early base weeks,
 *   R21 via the Thursday follow-up conflicts and R22 via the trailing low-feel streak.
 *
 * R04 easy-HR needs a profile `maxHr` (no `maxHr` disables the rule); the optional schema fields
 * `restingHr: 58` and `maxHr: 188` are added beside the verbatim Appendix A values.
 *
 * The 104-week dataset is the same loop: weeks 1-12 keep the scenario layout above and weeks
 * 13-104 follow the generic base/build progression with a recovery week every fourth week. No
 * second fixture exists, and no run mutates its input.
 */
import { isValidLocalDate } from '../date/local-date';
import { mondayOfWeek } from '../date/week';
import { activityLapSchema, activitySchema } from '../domain/activity';
import type { Activity, ActivityLap } from '../domain/activity';
import { goalSchema } from '../domain/goal';
import type { Goal } from '../domain/goal';
import { planSchema } from '../domain/plan';
import type { Plan, PlannedSession, PlanWeek } from '../domain/plan';
import { fitnessProfileSchema } from '../domain/profile';
import type { FitnessProfile } from '../domain/profile';
import { DEFAULT_AI_MONTHLY_CALL_BUDGET, userSettingsSchema } from '../domain/settings';
import type { UserSettings } from '../domain/settings';
import { strengthSessionSchema } from '../domain/strength';
import type {
  StrengthExercise,
  StrengthSession,
  StrengthSet,
  StrengthTemplate,
} from '../domain/strength';
import { RECORD_SCHEMA_VERSION } from '../records';
import {
  nextDayFollowUpSchema,
  runReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
} from '../review/schemas';
import type {
  NextDayFollowUp,
  PainEntry,
  RunReview,
  StrengthExerciseReview,
  StrengthReview,
  WeeklyReview,
} from '../review/schemas';
import type {
  ChallengeId,
  CompletionReason,
  CompletionValue,
  NextDayArea,
  PainLabel,
  StrengthDifficulty,
  StrengthForm,
  TankValue,
} from '../review/enums';
import { createUlid } from '../ulid';
import { createPrng } from './prng';
import type { SeededPrng } from './prng';

/** The default demo seed (F02 calls `generateDemoData` with this constant). */
export const DEMO_SEED = 20261101;

/** The Appendix A fitness profile values (envelope-free), plus the optional HR sensor pair. */
export type DemoProfileValues = Omit<
  FitnessProfile,
  'id' | 'schemaVersion' | 'createdAt' | 'updatedAt' | 'deletedAt'
>;

/** Freeze every object and array reachable from `value` (shallow type, deep runtime). */
function deepFreeze<T>(value: T): Readonly<T> {
  if (Array.isArray(value)) {
    for (const item of value) {
      deepFreeze(item);
    }
  } else if (typeof value === 'object' && value !== null) {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
  }

  return Object.freeze(value);
}

/** The Appendix A profile values, frozen; `generateDemoData` clones them into a record. */
export const DEMO_PROFILE: Readonly<DemoProfileValues> = deepFreeze({
  results: [{ distance_m: 21_097.5, time_s: 8_542, date: '2026-08-23', allOut: true }],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 20,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
  injuryHistory: 'none',
  restingHr: 58,
  maxHr: 188,
} satisfies DemoProfileValues);

/** The inputs of `generateDemoData`: the seed, Monday of week 1 and 12 or 104 weeks. */
export interface GenerateDemoDataInput {
  /** Non-negative integer seed; the only randomness source. */
  readonly seed: number;
  /** Local date `YYYY-MM-DD` of the Monday that starts week 1. */
  readonly startDate: string;
  /** `12` for the review dataset, `104` for the two-year dataset. */
  readonly weeks: 12 | 104;
}

/** The eight count fields `demoDatasetCounts` reads (F02 status line and QA assertions). */
export type DemoDataCounts = Record<
  | 'activities'
  | 'laps'
  | 'strengthSessions'
  | 'runReviews'
  | 'strengthReviews'
  | 'followUps'
  | 'weeklyReviews'
  | 'planWeeks',
  number
>;

/** The complete deterministic demo dataset; no advice, adjustments or drafts live here. */
export interface DemoData {
  readonly profile: FitnessProfile;
  readonly goal: Goal;
  readonly settings: UserSettings;
  readonly plan: Plan;
  readonly activities: Activity[];
  readonly laps: ActivityLap[];
  readonly strengthSessions: StrengthSession[];
  readonly runReviews: RunReview[];
  readonly strengthReviews: StrengthReview[];
  readonly followUps: NextDayFollowUp[];
  readonly weeklyReviews: WeeklyReview[];
}

/* ---------------------------------------------------------------------------------------------
 * Calendar arithmetic (no host clock and no host timezone)
 * ------------------------------------------------------------------------------------------- */

const MS_PER_DAY = 86_400_000;
const SECONDS_PER_DAY = 86_400;
const QUALITY_TIME_MINUTES = 5 * 60 + 30;
const LONG_TIME_MINUTES = 5 * 60;
const STRENGTH_TIME_MINUTES = 18 * 60;
const PLAN_TIME_MINUTES = 6 * 60;
const RECORD_TIME_MINUTES = 7 * 60;
const WEEKLY_REVIEW_TIME_MINUTES = 19 * 60;
const FOLLOW_UP_TIME_MINUTES = 7 * 60;

function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const adjustedMonth = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * adjustedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

function civilFromDays(days: number): { year: number; month: number; day: number } {
  const shifted = days + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const adjustedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * adjustedMonth + 2) / 5) + 1;
  const month = adjustedMonth + (adjustedMonth < 10 ? 3 : -9);

  return { year: year + (month <= 2 ? 1 : 0), month, day };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function pad4(value: number): string {
  return String(value).padStart(4, '0');
}

function parseLocalDate(localDate: string): { year: number; month: number; day: number } {
  return {
    year: Number(localDate.slice(0, 4)),
    month: Number(localDate.slice(5, 7)),
    day: Number(localDate.slice(8, 10)),
  };
}

function dayNumberOf(localDate: string): number {
  const { year, month, day } = parseLocalDate(localDate);
  return daysFromCivil(year, month, day);
}

function formatLocalDate(year: number, month: number, day: number): string {
  return `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
}

function addDays(localDate: string, days: number): string {
  const civil = civilFromDays(dayNumberOf(localDate) + days);
  return formatLocalDate(civil.year, civil.month, civil.day);
}

interface InstantInfo {
  readonly iso: string;
  readonly epochMs: number;
}

/**
 * An ISO-8601 `Z` instant built from a local date and a wall-clock minute of day. The date and
 * time are combined directly, so the instant never depends on the host timezone or clock.
 */
function atMinutes(localDate: string, minutesOfDay: number, extraSeconds = 0): InstantInfo {
  const totalSeconds = minutesOfDay * 60 + extraSeconds;
  const dayOffset = Math.floor(totalSeconds / SECONDS_PER_DAY);
  const secondsInDay = totalSeconds - dayOffset * SECONDS_PER_DAY;
  const dayNumber = dayNumberOf(localDate) + dayOffset;
  const civil = civilFromDays(dayNumber);
  const hours = Math.floor(secondsInDay / 3_600);
  const minutes = Math.floor((secondsInDay % 3_600) / 60);
  const seconds = secondsInDay % 60;
  const iso = `${formatLocalDate(civil.year, civil.month, civil.day)}T${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.000Z`;

  return {
    iso,
    epochMs: dayNumber * MS_PER_DAY + secondsInDay * 1_000,
  };
}

function slotMinutes(slot: PlannedSession['slot']): number {
  if (slot === 'strength') {
    return STRENGTH_TIME_MINUTES;
  }
  return slot === 'long' ? LONG_TIME_MINUTES : QUALITY_TIME_MINUTES;
}

/* ---------------------------------------------------------------------------------------------
 * Seeded identities and record envelopes
 * ------------------------------------------------------------------------------------------- */

function createIdFactory(prng: SeededPrng): (epochMs: number) => string {
  const used = new Set<string>();

  return (epochMs: number): string => {
    for (let attempt = 0; attempt < 64; attempt += 1) {
      const id = createUlid(epochMs, (count) => prng.nextBytes(count));
      if (!used.has(id)) {
        used.add(id);
        return id;
      }
    }

    throw new RangeError('generateDemoData: could not allocate a unique record id');
  };
}

interface EnvelopeFields {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt: null;
}

function envelopeAt(
  nextId: (epochMs: number) => string,
  localDate: string,
  minutesOfDay: number,
): { readonly envelope: EnvelopeFields; readonly instant: InstantInfo } {
  const instant = atMinutes(localDate, minutesOfDay);

  return {
    envelope: {
      id: nextId(instant.epochMs),
      schemaVersion: RECORD_SCHEMA_VERSION,
      createdAt: instant.iso,
      updatedAt: instant.iso,
      deletedAt: null,
    },
    instant,
  };
}

/* ---------------------------------------------------------------------------------------------
 * Validation
 * ------------------------------------------------------------------------------------------- */

interface SchemaIssueLike {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

interface SchemaLike<T> {
  safeParse(value: unknown):
    | { readonly success: true; readonly data: T }
    | {
        readonly success: false;
        readonly error: { readonly issues: readonly SchemaIssueLike[] };
      };
}

/**
 * Validate one emitted record and fail closed with a `RangeError` naming the record and field.
 * Exported for the colocated negative vectors; it is not part of the public demo barrel.
 */
export function assertDemoRecord<T>(name: string, schema: SchemaLike<T>, value: unknown): T {
  const result = schema.safeParse(value);

  // Narrow on the `error` property rather than the `success` discriminant: under `strict: false`
  // (the Phase 04 out-of-tree CommonJS probe) the discriminant does not narrow a boolean literal
  // union after the early return, while `in` narrowing works under both compiler modes.
  if ('error' in result) {
    const issue = result.error.issues[0];
    const field =
      issue === undefined || issue.path.length === 0 ? '(root)' : issue.path.map(String).join('.');
    const message = issue === undefined ? 'schema validation failed' : issue.message;

    throw new RangeError(`generateDemoData: ${name}.${field} is invalid: ${message}`);
  }

  return result.data;
}

/* ---------------------------------------------------------------------------------------------
 * Plan structure and scenario definitions
 * ------------------------------------------------------------------------------------------- */

type RunKind = 'easy' | 'quality' | 'test' | 'long';
type RunStatus = 'executed' | 'missed' | 'skipped' | 'shortened' | 'stopped';

interface RunSpec {
  kind: RunKind;
  title: string;
  plannedDistanceM: number;
  targetPaceSecPerKm: number | null;
  status: RunStatus;
  actualDistanceM: number | null;
  movingTimeS: number | null;
  avgHr: number | null;
  feltStrength: number | null;
  rpe: number | null;
  completion: CompletionValue | null;
  completionReason: CompletionReason | null;
  challenges: ChallengeId[];
  tank?: TankValue;
  sleepQuality?: number;
  legSoreness?: number;
  painLabel: PainLabel;
  pain: PainEntry[];
  painLevel: PainLabel;
  note?: string;
  lateByHours?: number;
}

type RunSpecInput = Partial<RunSpec> &
  Pick<RunSpec, 'kind' | 'title' | 'plannedDistanceM' | 'targetPaceSecPerKm'>;

function runSpec(input: RunSpecInput): RunSpec {
  const defaults: RunSpec = {
    kind: input.kind,
    title: input.title,
    plannedDistanceM: input.plannedDistanceM,
    targetPaceSecPerKm: input.targetPaceSecPerKm,
    status: 'executed',
    actualDistanceM: input.plannedDistanceM,
    movingTimeS: null,
    avgHr: null,
    feltStrength: 4,
    rpe: 6,
    completion: 'as_planned',
    completionReason: null,
    challenges: [],
    tank: 'plenty',
    sleepQuality: 4,
    legSoreness: 0,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    lateByHours: 2,
  };

  return { ...defaults, ...input } as RunSpec;
}

interface WeekDistances {
  readonly satMeters: number;
  readonly sunMeters: number;
}

const SCENARIO_DISTANCES: Readonly<Record<number, WeekDistances>> = {
  1: { satMeters: 6_000, sunMeters: 12_000 },
  2: { satMeters: 6_500, sunMeters: 13_000 },
  3: { satMeters: 7_000, sunMeters: 14_000 },
  4: { satMeters: 4_900, sunMeters: 9_800 },
  5: { satMeters: 7_000, sunMeters: 15_000 },
  6: { satMeters: 6_500, sunMeters: 18_000 },
  7: { satMeters: 7_000, sunMeters: 16_000 },
  8: { satMeters: 5_000, sunMeters: 11_100 },
  9: { satMeters: 7_000, sunMeters: 17_000 },
  10: { satMeters: 6_000, sunMeters: 18_000 },
  11: { satMeters: 8_000, sunMeters: 19_000 },
  12: { satMeters: 5_900, sunMeters: 13_000 },
};

function buildWeekDistances(weeks: 12 | 104): WeekDistances[] {
  const list: WeekDistances[] = [];

  for (let weekNo = 1; weekNo <= weeks; weekNo += 1) {
    const scenario = SCENARIO_DISTANCES[weekNo];
    if (scenario !== undefined) {
      list.push(scenario);
      continue;
    }

    if (weekNo % 4 === 0) {
      const previous = list[list.length - 1];
      list.push({
        satMeters: Math.round(previous.satMeters * 0.7),
        sunMeters: Math.round(previous.sunMeters * 0.7),
      });
      continue;
    }

    const cycle = (weekNo - 13) % 10;
    list.push({
      satMeters: Math.round((6 + (cycle % 5) * 0.5) * 1_000),
      sunMeters: Math.round((14 + cycle * 0.5) * 1_000),
    });
  }

  return list;
}

function phaseForWeek(weekNo: number, weeks: number): PlanWeek['phase'] {
  if (weekNo <= Math.floor(weeks * 0.5)) {
    return 'base';
  }
  if (weekNo <= Math.floor(weeks * 0.85)) {
    return 'build';
  }
  if (weekNo <= Math.floor(weeks * 0.95)) {
    return 'peak';
  }
  return 'taper';
}

const NIGGLE_PAIN: PainEntry = {
  area: 'calf',
  side: 'left',
  severity: 3,
  character: 'tightness',
  when: 'during',
  effect: 'changed_form',
};

const PAIN_ENTRY: PainEntry = {
  area: 'calf',
  side: 'left',
  severity: 5,
  character: 'sharp',
  when: 'during',
  effect: 'stopped',
};

const HEAT_STOMACH: ChallengeId[] = ['heat_humidity', 'stomach'];

function scenarioRunSpecs(
  weekNo: number,
  distances: WeekDistances,
): {
  sat: RunSpec;
  sun: RunSpec;
} {
  switch (weekNo) {
    case 1:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 3_000,
          avgHr: 144,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 6_060,
          avgHr: 148,
        }),
      };
    case 2:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 3_283,
          avgHr: 146,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 6_565,
          avgHr: 149,
        }),
      };
    case 3:
      return {
        sat: runSpec({
          kind: 'quality',
          title: 'Saturday tempo',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 392,
          movingTimeS: 2_758,
          avgHr: 162,
          feltStrength: 1,
          rpe: 9,
          tank: 'little',
          sleepQuality: 2,
          legSoreness: 1,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 7_000,
          avgHr: 150,
          feltStrength: 2,
          rpe: 8,
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
        }),
      };
    case 4:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 2_499,
          avgHr: 142,
          feltStrength: 2,
          rpe: 8,
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 5_047,
          avgHr: 146,
          feltStrength: 1,
          rpe: 9,
          tank: 'little',
          sleepQuality: 2,
          legSoreness: 1,
        }),
      };
    case 5:
      return {
        sat: runSpec({
          kind: 'quality',
          title: 'Saturday tempo',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 392,
          movingTimeS: 2_961,
          avgHr: 164,
          feltStrength: 3,
          rpe: 7,
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
          painLabel: 'niggle',
          pain: [NIGGLE_PAIN],
          painLevel: 'niggle',
          note: 'left calf felt tight',
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 7_500,
          avgHr: 152,
        }),
      };
    case 6:
      return {
        sat: runSpec({
          kind: 'quality',
          title: 'Saturday tempo',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 392,
          movingTimeS: 2_763,
          avgHr: 165,
          feltStrength: 3,
          rpe: 7,
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 7_470,
          avgHr: 168,
          rpe: 7,
          tank: 'little',
          sleepQuality: 3,
        }),
      };
    case 7:
      return {
        sat: runSpec({
          kind: 'quality',
          title: 'Saturday tempo',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 392,
          status: 'missed',
          actualDistanceM: null,
          movingTimeS: null,
          avgHr: null,
          feltStrength: null,
          rpe: null,
          completion: null,
          completionReason: null,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          status: 'missed',
          actualDistanceM: null,
          movingTimeS: null,
          avgHr: null,
          feltStrength: null,
          rpe: null,
          completion: null,
          completionReason: null,
        }),
      };
    case 8:
      return {
        sat: runSpec({
          kind: 'test',
          title: 'Saturday 5K time trial',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 355,
          status: 'stopped',
          actualDistanceM: 3_200,
          movingTimeS: 1_200,
          avgHr: 168,
          feltStrength: 3,
          rpe: 8,
          completion: 'stopped_early',
          completionReason: 'pain',
          tank: 'empty',
          sleepQuality: 2,
          legSoreness: 1,
          painLabel: 'pain',
          pain: [PAIN_ENTRY],
          painLevel: 'pain',
          note: 'stopped with left calf pain',
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 5_495,
          avgHr: 150,
        }),
      };
    case 9:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 3_500,
          avgHr: 161,
          feltStrength: 3,
          rpe: 5,
          tank: 'little',
          sleepQuality: 3,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          status: 'skipped',
          actualDistanceM: null,
          movingTimeS: null,
          avgHr: null,
          feltStrength: null,
          rpe: null,
          completion: 'skipped',
          completionReason: 'time',
          lateByHours: 3,
        }),
      };
    case 10:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          status: 'shortened',
          actualDistanceM: 4_000,
          movingTimeS: 2_040,
          avgHr: 158,
          feltStrength: 3,
          rpe: 5,
          completion: 'shortened',
          completionReason: 'time',
          tank: 'little',
          sleepQuality: 3,
          note: 'shortened for time',
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 9_090,
          avgHr: 152,
          feltStrength: 3,
          rpe: 7,
          challenges: [...HEAT_STOMACH],
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
          note: 'hot morning',
        }),
      };
    case 11:
      return {
        sat: runSpec({
          kind: 'quality',
          title: 'Saturday tempo',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: 392,
          status: 'skipped',
          actualDistanceM: null,
          movingTimeS: null,
          avgHr: null,
          feltStrength: null,
          rpe: null,
          completion: 'skipped',
          completionReason: 'time',
          lateByHours: 3,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 9_785,
          avgHr: 154,
          feltStrength: 1,
          rpe: 9,
          challenges: [...HEAT_STOMACH],
          tank: 'little',
          sleepQuality: 2,
          legSoreness: 1,
          note: 'very hot',
        }),
      };
    case 12:
      return {
        sat: runSpec({
          kind: 'easy',
          title: 'Saturday easy strides',
          plannedDistanceM: distances.satMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 3_068,
          avgHr: 160,
          feltStrength: 2,
          rpe: 8,
          challenges: [...HEAT_STOMACH],
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
        }),
        sun: runSpec({
          kind: 'long',
          title: 'Sunday long run',
          plannedDistanceM: distances.sunMeters,
          targetPaceSecPerKm: null,
          movingTimeS: 6_825,
          avgHr: 153,
          feltStrength: 2,
          rpe: 8,
          challenges: [...HEAT_STOMACH],
          tank: 'little',
          sleepQuality: 3,
          legSoreness: 1,
        }),
      };
    default:
      throw new RangeError(`generateDemoData: no scenario run spec for week ${weekNo}`);
  }
}

function genericRunSpecs(
  weekNo: number,
  isRecovery: boolean,
  distances: WeekDistances,
): { sat: RunSpec; sun: RunSpec } {
  const satQuality = !isRecovery && weekNo % 2 === 1;
  const satTarget = satQuality ? 392 : null;
  const satPace = satQuality ? 394 : 505;

  return {
    sat: runSpec({
      kind: satQuality ? 'quality' : 'easy',
      title: satQuality ? 'Saturday tempo' : 'Saturday easy strides',
      plannedDistanceM: distances.satMeters,
      targetPaceSecPerKm: satTarget,
      movingTimeS: Math.round((distances.satMeters / 1_000) * satPace),
      avgHr: satQuality ? 160 : 145,
      rpe: satQuality ? 7 : 5,
    }),
    sun: runSpec({
      kind: 'long',
      title: 'Sunday long run',
      plannedDistanceM: distances.sunMeters,
      targetPaceSecPerKm: null,
      movingTimeS: Math.round((distances.sunMeters / 1_000) * 510),
      avgHr: 149,
      rpe: 6,
    }),
  };
}

/* ---------------------------------------------------------------------------------------------
 * Strength templates (Appendix D, synthetic exercise ids)
 * ------------------------------------------------------------------------------------------- */

interface ExerciseDef {
  readonly exerciseId: string;
  readonly name: string;
  readonly baseWeightKg: number;
  readonly plannedReps: number;
  readonly sets: number;
}

const STRENGTH_EXERCISES: Readonly<Record<StrengthTemplate, readonly ExerciseDef[]>> = {
  A: [
    { exerciseId: 'back_squat', name: 'Squat', baseWeightKg: 40, plannedReps: 8, sets: 3 },
    {
      exerciseId: 'romanian_deadlift',
      name: 'Romanian deadlift',
      baseWeightKg: 35,
      plannedReps: 8,
      sets: 3,
    },
    {
      exerciseId: 'bulgarian_split_squat',
      name: 'Split squat',
      baseWeightKg: 14,
      plannedReps: 8,
      sets: 3,
    },
    {
      exerciseId: 'calf_raise_straight_knee',
      name: 'Calf raise',
      baseWeightKg: 20,
      plannedReps: 12,
      sets: 3,
    },
    { exerciseId: 'plank', name: 'Plank', baseWeightKg: 0, plannedReps: 30, sets: 3 },
  ],
  B: [
    {
      exerciseId: 'step_up_knee_drive',
      name: 'Step-up',
      baseWeightKg: 12,
      plannedReps: 10,
      sets: 3,
    },
    { exerciseId: 'hip_thrust', name: 'Hip thrust', baseWeightKg: 30, plannedReps: 10, sets: 3 },
    {
      exerciseId: 'single_leg_deadlift',
      name: 'Single-leg deadlift',
      baseWeightKg: 14,
      plannedReps: 8,
      sets: 3,
    },
    { exerciseId: 'push_up', name: 'Push-up', baseWeightKg: 0, plannedReps: 10, sets: 3 },
    {
      exerciseId: 'bent_over_row',
      name: 'Bent-over row',
      baseWeightKg: 18,
      plannedReps: 10,
      sets: 3,
    },
    { exerciseId: 'dead_bug', name: 'Dead bug', baseWeightKg: 0, plannedReps: 10, sets: 3 },
  ],
  C: [
    { exerciseId: 'hip_mobility', name: 'Hip mobility', baseWeightKg: 0, plannedReps: 10, sets: 2 },
    { exerciseId: 'band_walk', name: 'Band walk', baseWeightKg: 0, plannedReps: 12, sets: 2 },
    {
      exerciseId: 'calf_raise_straight_knee',
      name: 'Calf raise',
      baseWeightKg: 20,
      plannedReps: 12,
      sets: 3,
    },
    { exerciseId: 'core_bracing', name: 'Core bracing', baseWeightKg: 0, plannedReps: 10, sets: 2 },
    { exerciseId: 'foam_roll', name: 'Foam roll', baseWeightKg: 0, plannedReps: 10, sets: 1 },
  ],
};

const TEMPLATE_ORDER: readonly StrengthTemplate[] = ['A', 'B', 'C'];
const STRENGTH_WEEKDAYS: Readonly<
  Record<StrengthTemplate, { day: 'mon' | 'wed' | 'thu'; offset: number; title: string }>
> = {
  A: { day: 'mon', offset: 0, title: 'Strength A' },
  B: { day: 'wed', offset: 2, title: 'Strength B' },
  C: { day: 'thu', offset: 3, title: 'Strength C' },
};

function templateSessionIdFor(
  kind: RunKind,
  slot: 'quality' | 'long',
  phase: PlanWeek['phase'],
): string | null {
  if (kind === 'test') {
    return null;
  }
  if (slot === 'long') {
    if (phase === 'base') {
      return 'l-easy';
    }
    if (phase === 'build') {
      return 'l-build-easy';
    }
    if (phase === 'peak') {
      return 'l-peak-easy';
    }
    return 'l-taper-16';
  }
  if (kind === 'easy') {
    return 'q-base-strides';
  }
  if (phase === 'base') {
    return 'q-base-tempo';
  }
  if (phase === 'build') {
    return 'q-build-tempo';
  }
  if (phase === 'peak') {
    return 'q-peak-racepace';
  }
  return 'q-taper-sharp';
}

/* ---------------------------------------------------------------------------------------------
 * Record builders
 * ------------------------------------------------------------------------------------------- */

function buildLaps(
  prng: SeededPrng,
  distanceM: number,
  movingTimeS: number,
  avgHr: number,
): ActivityLap[] {
  const count = prng.nextInt(2, 4);
  const laps: ActivityLap[] = [];
  let remainingDistance = distanceM;
  let remainingTime = movingTimeS;

  for (let index = 1; index <= count; index += 1) {
    const partsLeft = count - index + 1;
    const isLast = index === count;
    const lapDistance = isLast
      ? remainingDistance
      : Math.max(1, Math.floor(remainingDistance / partsLeft));
    const lapDuration = isLast ? remainingTime : Math.max(0, Math.floor(remainingTime / partsLeft));
    const lapHr = Math.min(250, Math.max(25, avgHr + prng.nextInt(-3, 5)));

    laps.push({ index, distanceM: lapDistance, durationS: lapDuration, avgHr: lapHr });
    remainingDistance -= lapDistance;
    remainingTime -= lapDuration;
  }

  return laps;
}

function buildActivity(
  prng: SeededPrng,
  nextId: (epochMs: number) => string,
  plannedSession: PlannedSession,
  spec: RunSpec,
): Activity {
  const startMinutes = slotMinutes(plannedSession.slot);
  const { envelope, instant } = envelopeAt(nextId, plannedSession.date, startMinutes);
  const baseHr = spec.avgHr ?? 145;
  const avgHr = Math.min(250, Math.max(25, baseHr + prng.nextInt(0, 2)));
  const maxHr = Math.min(250, avgHr + 12 + prng.nextInt(0, 3));
  const distanceM = spec.actualDistanceM ?? spec.plannedDistanceM;
  const movingTimeS = spec.movingTimeS ?? 0;
  const laps = buildLaps(prng, distanceM, movingTimeS, avgHr);

  return {
    ...envelope,
    source: 'manual',
    startTime: instant.iso,
    localDate: plannedSession.date,
    distanceM,
    movingTimeS,
    avgHr,
    maxHr,
    cadence: prng.nextInt(166, 178),
    elevationGainM: prng.nextInt(18, 65),
    rpe: spec.rpe,
    painFlag: spec.painLevel === 'pain',
    note: spec.note ?? null,
    plannedSessionId: plannedSession.id,
    fileSha256: null,
    laps,
  };
}

function buildRunReview(
  nextId: (epochMs: number) => string,
  plannedSession: PlannedSession,
  spec: RunSpec,
  activity: Activity | null,
): RunReview {
  const startMinutes = slotMinutes(plannedSession.slot);
  const skipped = spec.status === 'skipped';
  const delaySeconds = skipped ? 3 * 3_600 : (spec.movingTimeS ?? 0) + 2 * 3_600;
  const { envelope } = envelopeAt(nextId, plannedSession.date, startMinutes);
  const reviewedAt = atMinutes(plannedSession.date, startMinutes, delaySeconds).iso;

  return {
    ...envelope,
    plannedSessionId: plannedSession.id,
    activityId: activity === null ? null : activity.id,
    sessionDate: plannedSession.date,
    reviewedAt,
    lateByHours: spec.lateByHours ?? (skipped ? 3 : 2),
    feltStrength: spec.feltStrength,
    rpe: spec.rpe,
    ...(spec.completion !== null ? { completion: spec.completion } : {}),
    ...(spec.completionReason !== null ? { completionReason: spec.completionReason } : {}),
    painLabel: spec.painLabel,
    pain: spec.pain.map((entry) => ({ ...entry })),
    painLevel: spec.painLevel,
    ...(!skipped && spec.legSoreness !== undefined ? { legSoreness: spec.legSoreness } : {}),
    challenges: [...spec.challenges],
    ...(!skipped && spec.tank !== undefined ? { tank: spec.tank } : {}),
    ...(!skipped && spec.sleepQuality !== undefined ? { sleepQuality: spec.sleepQuality } : {}),
    ...(spec.note !== undefined ? { note: spec.note } : {}),
  };
}

function followUpSoreness(weekNo: number, template: StrengthTemplate): number {
  if (weekNo === 5) {
    return template === 'C' ? 2 : 1;
  }
  if (weekNo === 8) {
    return template === 'C' ? 2 : 1;
  }
  if (weekNo === 9) {
    return template === 'A' ? 2 : 1;
  }
  if (weekNo === 11) {
    return template === 'C' ? 2 : 1;
  }
  if (weekNo === 12) {
    return template === 'A' ? 1 : template === 'B' ? 0 : 1;
  }
  if (weekNo <= 4) {
    return template === 'A' ? 0 : 1;
  }
  if (weekNo === 6 || weekNo === 7 || weekNo === 10) {
    return 1;
  }
  return template === 'A' ? 0 : 1;
}

interface StrengthWeekResult {
  session: StrengthSession;
  review: StrengthReview;
  followUp: NextDayFollowUp;
}

function buildStrengthRecords(
  nextId: (epochMs: number) => string,
  plannedSession: PlannedSession,
  template: StrengthTemplate,
  weekNo: number,
): StrengthWeekResult {
  const date = plannedSession.date;
  const lowWeek = weekNo === 11 || weekNo === 12;
  const sessionExercises: StrengthExercise[] = [];
  const reviewExercises: StrengthExerciseReview[] = [];

  for (const def of STRENGTH_EXERCISES[template]) {
    const overreach = lowWeek && def.exerciseId === 'back_squat';
    const bodyweight = def.baseWeightKg === 0;
    const sets: StrengthSet[] = [];

    for (let setNo = 1; setNo <= def.sets; setNo += 1) {
      sets.push({
        setNo,
        plannedReps: def.plannedReps,
        plannedWeightKg: def.baseWeightKg,
        reps: overreach ? Math.max(0, def.plannedReps - 1) : def.plannedReps,
        weightKg: def.baseWeightKg,
        done: true,
      });
    }

    sessionExercises.push({
      exerciseId: def.exerciseId,
      name: def.name,
      skipped: false,
      skipReason: null,
      sets: sets.map((set) => ({ ...set })),
    });

    const repsInReserve = overreach ? 0 : bodyweight ? 1 : lowWeek ? 1 : weekNo > 12 ? 2 : 3;
    const extraSetsPossible = overreach ? 0 : bodyweight ? 0 : lowWeek ? 0 : weekNo > 12 ? 1 : 2;
    const form: StrengthForm = overreach || lowWeek ? 'ok' : 'clean';
    const difficulty: StrengthDifficulty = overreach ? 'harder' : 'as_expected';

    reviewExercises.push({
      exerciseId: def.exerciseId,
      sets: sets.map((set) => ({ ...set })),
      repsInReserve,
      extraSetsPossible,
      form,
      difficulty,
    });
  }

  const { envelope: sessionEnvelope } = envelopeAt(nextId, date, STRENGTH_TIME_MINUTES);
  const session: StrengthSession = {
    ...sessionEnvelope,
    date,
    template,
    plannedSessionId: plannedSession.id,
    exercises: sessionExercises,
  };

  const { envelope: reviewEnvelope } = envelopeAt(nextId, date, STRENGTH_TIME_MINUTES);
  const review: StrengthReview = {
    ...reviewEnvelope,
    plannedSessionId: plannedSession.id,
    date,
    template,
    exercises: reviewExercises,
    strengthFeel: lowWeek ? (weekNo === 11 ? 1 : 2) : 4,
    rpe: lowWeek ? 8 : 6,
    energyBefore: lowWeek ? 2 : 4,
    challenges: lowWeek ? ['low_energy'] : [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: atMinutes(date, STRENGTH_TIME_MINUTES + 90).iso,
    lateByHours: 1.5,
  };

  const soreness = followUpSoreness(weekNo, template);
  const followUpDate = addDays(date, 1);
  const { envelope: followUpEnvelope } = envelopeAt(nextId, followUpDate, FOLLOW_UP_TIME_MINUTES);
  const areas: NextDayArea[] | undefined =
    soreness > 0 ? (template === 'C' ? ['calves'] : ['quads']) : undefined;
  const followUp: NextDayFollowUp = {
    ...followUpEnvelope,
    strengthReviewId: review.id,
    date: followUpDate,
    legSoreness: soreness,
    ...(areas !== undefined ? { areas } : {}),
  };

  return { session, review, followUp };
}

function buildWeeklyReview(
  prng: SeededPrng,
  nextId: (epochMs: number) => string,
  weekNo: number,
  weekStartDate: string,
): WeeklyReview {
  const sunday = addDays(weekStartDate, 6);
  const { envelope } = envelopeAt(nextId, sunday, WEEKLY_REVIEW_TIME_MINUTES);
  const lowWeek = weekNo === 11 || weekNo === 12;
  const hotWeek = weekNo >= 10 && weekNo <= 12;
  const energy = lowWeek ? 2 : prng.nextInt(3, 5);
  const motivation = lowWeek ? 3 : prng.nextInt(3, 5);
  const sleepAvg = lowWeek ? (weekNo === 11 ? 2 : 3) : prng.nextInt(3, 4);
  const stress = lowWeek ? 4 : prng.nextInt(2, 3);
  const note = weekNo === 12 ? 'hot week, low energy' : undefined;

  return {
    ...envelope,
    weekNo,
    energy,
    motivation,
    sleepAvg,
    stress,
    ...(hotWeek ? { topChallenge: 'heat_humidity' as const } : {}),
    ...(note !== undefined ? { note } : {}),
  };
}

/* ---------------------------------------------------------------------------------------------
 * Public generator and counts
 * ------------------------------------------------------------------------------------------- */

function buildPlannedSession(
  nextId: (epochMs: number) => string,
  weekNo: number,
  day: 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun',
  date: string,
  slot: PlannedSession['slot'],
  kind: string,
  title: string,
  plannedDistanceM: number,
  targets: PlannedSession['targets'],
  strengthTemplate: PlannedSession['strengthTemplate'],
  templateSessionId: string | null,
): PlannedSession {
  const instant = atMinutes(date, slotMinutes(slot));

  return {
    id: nextId(instant.epochMs),
    weekNo,
    day,
    date,
    slot,
    kind,
    title,
    plannedDistanceM,
    targets,
    strengthTemplate,
    templateSessionId,
  };
}

/**
 * Build the deterministic demo dataset for `input`.
 *
 * @throws {RangeError} for invalid input (naming the argument) or a record that would fail its
 *   shared schema (naming the record and field); a partial dataset is never returned.
 */
export function generateDemoData(input: GenerateDemoDataInput): DemoData {
  if (typeof input !== 'object' || input === null) {
    throw new RangeError('generateDemoData: input must be an object with seed, startDate, weeks');
  }

  const { seed, startDate, weeks } = input;

  if (!Number.isInteger(seed) || seed < 0) {
    throw new RangeError(
      `generateDemoData: seed must be a non-negative integer, received ${String(seed)}`,
    );
  }

  if (
    typeof startDate !== 'string' ||
    !isValidLocalDate(startDate) ||
    mondayOfWeek(startDate) !== startDate
  ) {
    throw new RangeError(
      `generateDemoData: startDate must be a Monday YYYY-MM-DD, received ${String(startDate)}`,
    );
  }

  if (weeks !== 12 && weeks !== 104) {
    throw new RangeError(`generateDemoData: weeks must be 12 or 104, received ${String(weeks)}`);
  }

  const prng = createPrng(seed);
  const nextId = createIdFactory(prng);
  const distances = buildWeekDistances(weeks);

  const profileInstant = atMinutes('2026-08-23', RECORD_TIME_MINUTES);
  const profile: FitnessProfile = {
    ...DEMO_PROFILE,
    id: nextId(profileInstant.epochMs),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: profileInstant.iso,
    updatedAt: profileInstant.iso,
    deletedAt: null,
    results: DEMO_PROFILE.results.map((result) => ({ ...result })),
    runDays: [...DEMO_PROFILE.runDays],
    strengthDays: [...DEMO_PROFILE.strengthDays],
  };

  const goalInstant = atMinutes(startDate, RECORD_TIME_MINUTES);
  const goal: Goal = {
    id: nextId(goalInstant.epochMs),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: goalInstant.iso,
    updatedAt: goalInstant.iso,
    deletedAt: null,
    distance_m: 42_195,
    time_s: 14_400,
    raceDate: '2027-06-20',
  };

  const settingsInstant = atMinutes(startDate, RECORD_TIME_MINUTES);
  const settings: UserSettings = {
    id: nextId(settingsInstant.epochMs),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: settingsInstant.iso,
    updatedAt: settingsInstant.iso,
    deletedAt: null,
    timezone: 'Asia/Jakarta',
    units: 'metric',
    defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
    ai: { enabled: false, monthlyCallBudget: DEFAULT_AI_MONTHLY_CALL_BUDGET },
  };

  const planInstant = atMinutes(startDate, PLAN_TIME_MINUTES);
  const planId = nextId(planInstant.epochMs);

  const planWeeks: PlanWeek[] = [];
  const activities: Activity[] = [];
  const laps: ActivityLap[] = [];
  const strengthSessions: StrengthSession[] = [];
  const strengthReviews: StrengthReview[] = [];
  const followUps: NextDayFollowUp[] = [];
  const runReviews: RunReview[] = [];
  const weeklyReviews: WeeklyReview[] = [];

  for (let weekNo = 1; weekNo <= weeks; weekNo += 1) {
    const weekStart = addDays(startDate, (weekNo - 1) * 7);
    const phase = phaseForWeek(weekNo, weeks);
    const isRecovery = weekNo % 4 === 0;
    const weekDistances = distances[weekNo - 1];
    const specs =
      weekNo <= 12
        ? scenarioRunSpecs(weekNo, weekDistances)
        : genericRunSpecs(weekNo, isRecovery, weekDistances);

    const strengthSessionsPlanned: Record<StrengthTemplate, PlannedSession> = {
      A: buildPlannedSession(
        nextId,
        weekNo,
        STRENGTH_WEEKDAYS.A.day,
        addDays(weekStart, STRENGTH_WEEKDAYS.A.offset),
        'strength',
        'strength',
        STRENGTH_WEEKDAYS.A.title,
        0,
        [],
        'A',
        null,
      ),
      B: buildPlannedSession(
        nextId,
        weekNo,
        STRENGTH_WEEKDAYS.B.day,
        addDays(weekStart, STRENGTH_WEEKDAYS.B.offset),
        'strength',
        'strength',
        STRENGTH_WEEKDAYS.B.title,
        0,
        [],
        'B',
        null,
      ),
      C: buildPlannedSession(
        nextId,
        weekNo,
        STRENGTH_WEEKDAYS.C.day,
        addDays(weekStart, STRENGTH_WEEKDAYS.C.offset),
        'strength',
        'strength',
        STRENGTH_WEEKDAYS.C.title,
        0,
        [],
        'C',
        null,
      ),
    };

    const satTargets =
      specs.sat.targetPaceSecPerKm === null
        ? []
        : [
            {
              label: specs.sat.kind === 'test' ? 'time_trial' : 'tempo',
              paceSecPerKm: specs.sat.targetPaceSecPerKm,
            },
          ];
    const satSession = buildPlannedSession(
      nextId,
      weekNo,
      'sat',
      addDays(weekStart, 5),
      'quality',
      specs.sat.kind,
      specs.sat.title,
      specs.sat.plannedDistanceM,
      satTargets,
      null,
      templateSessionIdFor(specs.sat.kind, 'quality', phase),
    );

    const sunSession = buildPlannedSession(
      nextId,
      weekNo,
      'sun',
      addDays(weekStart, 6),
      'long',
      specs.sun.kind,
      specs.sun.title,
      specs.sun.plannedDistanceM,
      [],
      null,
      templateSessionIdFor(specs.sun.kind, 'long', phase),
    );

    const sessions: PlannedSession[] = [
      strengthSessionsPlanned.A,
      strengthSessionsPlanned.B,
      strengthSessionsPlanned.C,
      satSession,
      sunSession,
    ];
    const plannedKm = (specs.sat.plannedDistanceM + specs.sun.plannedDistanceM) / 1_000;

    planWeeks.push({
      weekNo,
      phase,
      startDate: weekStart,
      plannedKm,
      isRecovery,
      sessions,
    });

    for (const [plannedSession, spec] of [
      [satSession, specs.sat],
      [sunSession, specs.sun],
    ] as const) {
      if (spec.status === 'missed') {
        continue;
      }

      const activity =
        spec.status === 'skipped' ? null : buildActivity(prng, nextId, plannedSession, spec);
      if (activity !== null) {
        activities.push(activity);
        laps.push(...activity.laps.map((lap) => ({ ...lap })));
      }

      runReviews.push(buildRunReview(nextId, plannedSession, spec, activity));
    }

    for (const template of TEMPLATE_ORDER) {
      const result = buildStrengthRecords(
        nextId,
        strengthSessionsPlanned[template],
        template,
        weekNo,
      );
      strengthSessions.push(result.session);
      strengthReviews.push(result.review);
      followUps.push(result.followUp);
    }

    weeklyReviews.push(buildWeeklyReview(prng, nextId, weekNo, weekStart));
  }

  const plan: Plan = {
    id: planId,
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: planInstant.iso,
    updatedAt: planInstant.iso,
    deletedAt: null,
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: `demo-marathon-2day-v1-${weeks}w-${startDate}`,
    weeks: planWeeks,
  };

  assertDemoRecord('profile', fitnessProfileSchema, profile);
  assertDemoRecord('goal', goalSchema, goal);
  assertDemoRecord('settings', userSettingsSchema, settings);
  assertDemoRecord('plan', planSchema, plan);
  activities.forEach((activity, index) => {
    assertDemoRecord(`activities[${index}]`, activitySchema, activity);
    activity.laps.forEach((lap, lapIndex) => {
      assertDemoRecord(`activities[${index}].laps[${lapIndex}]`, activityLapSchema, lap);
    });
  });
  laps.forEach((lap, index) => {
    assertDemoRecord(`laps[${index}]`, activityLapSchema, lap);
  });
  strengthSessions.forEach((session, index) => {
    assertDemoRecord(`strengthSessions[${index}]`, strengthSessionSchema, session);
  });
  runReviews.forEach((review, index) => {
    assertDemoRecord(`runReviews[${index}]`, runReviewSchema, review);
  });
  strengthReviews.forEach((review, index) => {
    assertDemoRecord(`strengthReviews[${index}]`, strengthReviewSchema, review);
  });
  followUps.forEach((followUp, index) => {
    assertDemoRecord(`followUps[${index}]`, nextDayFollowUpSchema, followUp);
  });
  weeklyReviews.forEach((review, index) => {
    assertDemoRecord(`weeklyReviews[${index}]`, weeklyReviewSchema, review);
  });

  return {
    profile,
    goal,
    settings,
    plan,
    activities,
    laps,
    strengthSessions,
    runReviews,
    strengthReviews,
    followUps,
    weeklyReviews,
  };
}

/** Count the arrays of a demo dataset for the F02 status line and QA assertions. */
export function demoDatasetCounts(data: DemoData): DemoDataCounts {
  return {
    activities: data.activities.length,
    laps: data.laps.length,
    strengthSessions: data.strengthSessions.length,
    runReviews: data.runReviews.length,
    strengthReviews: data.strengthReviews.length,
    followUps: data.followUps.length,
    weeklyReviews: data.weeklyReviews.length,
    planWeeks: data.plan.weeks.length,
  };
}
