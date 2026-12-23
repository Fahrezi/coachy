/**
 * Pure helpers shared by the Phase 8 rules R01-R14 (F02).
 *
 * Everything here is deterministic and side-effect free: civil-calendar date arithmetic with no
 * host clock, host timezone or rollover parser; activity/plan/review matching; pace math; and the
 * thin advice/draft builders every rule uses. Thresholds that already exist in `ENGINE_CONFIG` or
 * the shared `REVIEW_CONFIG` are read from there; the remaining spec-silent rule numbers (see the
 * F02 dev report) live once in the frozen `RULE_THRESHOLDS` object below, never inside a rule.
 */
import type {
  Activity,
  FitnessProfile,
  NextDayFollowUp,
  PlanWeek,
  PlannedSession,
  RunReview,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import { ENGINE_CONFIG } from '../config';
import type {
  AdjustmentDraft,
  EngineAdvice,
  EvaluateContext,
  Rule,
  RuleResult,
  RuleSeverity,
} from '../types';

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const MAX_ADVICE_LENGTH = 400;
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/;

const QUALITY_KIND_PATTERN =
  /(quality|tempo|threshold|interval|repetition|cruise|strides|race|test|time_trial)/i;
const RACE_TEST_PATTERN = /race|test|time_trial/;
const RACE_TEST_MARKER_PATTERN = /(race|test|time[_ ]trial)/i;
const LOWER_BODY_PATTERN = /(squat|deadlift|rdl|lunge|leg|glute|hip|hamstring|quad|calf)/;

/**
 * Rule numbers not present in `ENGINE_CONFIG` (F02 cannot edit `config.ts`; see dev report
 * "Known gap"). Numbers that overlap an existing engine/review threshold are read from that
 * object instead of repeated here.
 */
export const RULE_THRESHOLDS = Object.freeze({
  /** R01: 1 + the engine's 10% weekly increase cap = 1.10. */
  volumeJumpRatio: 1 + ENGINE_CONFIG.maxWeeklyIncreasePctDefault / 100,
  /** R01/R08: default `reduce_volume` percentage (equal to the engine default cap). */
  reduceVolumeDefaultPct: ENGINE_CONFIG.maxWeeklyIncreasePctDefault,
  /** R02/R03/R11: trailing "last 7 days" window. */
  recentWindowDays: ENGINE_CONFIG.weeklyLimitDays,
  /** R04: calibrated easy-HR ceiling = restingHr + fraction x (maxHr - restingHr) (DR-97). */
  easyHrFraction: 0.75,
  restingHrDefault: 60,
  /** R04: 3 high-HR easy runs inside 3 weeks (21 local days) suggests an early recovery week. */
  easyHrRecoveryRunCount: 3,
  easyHrRecoveryWindowDays: 21,
  /** R05: more than 15 s/km slower than the quality target on 2 consecutive quality runs. */
  qualitySlowSecondsPerKm: 15,
  /** R05: slower-only draft defaults 10 s/km for `adjustPaceDefaultWeeks` weeks. */
  adjustPaceSlowBySecondsPerKm: 10,
  adjustPaceWeeks: ENGINE_CONFIG.adjustPaceDefaultWeeks,
  /** R06: easy/long pace faster than easyFast - 15 s/km. */
  easyTooFastMarginSecondsPerKm: 15,
  /** R07: RPE 9 once, or RPE 8 on 2 sessions within 5 days. */
  highRpeOnce: 9,
  highRpePair: 8,
  highRpePairWindowDays: 5,
  /** R09: a long run of at least 18 km. */
  fuelingLongRunKm: 18,
  /** R10: heavy leg strength within 48 h before a quality session. */
  strengthConflictHours: 48,
  /** R10: next-day `legSoreness` at or above this warns (shared review readiness threshold). */
  sorenessWarnMin: ENGINE_CONFIG.soreAmberMin,
  /** R12: each half of the 4-week easy-trend comparison. */
  easyTrendWindowDays: 14,
  /** R13: Saturday quality slower than target by more than 10 s/km before a Sunday long run. */
  backToBackMarginSecondsPerKm: 10,
  /** R14: baseline older than 8 weeks (56 days). */
  staleFitnessDays: 8 * 7,
});

export interface ParsedNow {
  readonly localDate: string;
  readonly epochMs: number;
}

export interface PlannedSessionEntry {
  readonly week: PlanWeek;
  readonly session: PlannedSession;
}

export interface DatedActivity {
  readonly activity: Activity;
  readonly date: string;
  readonly day: number;
}

export interface DatedRunReview {
  readonly review: RunReview;
  readonly date: string;
  readonly day: number;
}

/* ---------------------------------------------------------------------------------------------
 * Civil calendar arithmetic (no host clock, no host timezone, no rollover parser)
 * ------------------------------------------------------------------------------------------- */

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

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function lengthOfMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

function formatCivil(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dayNumberFromString(value: string): number | null {
  const match = LOCAL_DATE_PATTERN.exec(value);
  if (match === null) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12) {
    return null;
  }
  if (day < 1 || day > lengthOfMonth(year, month)) {
    return null;
  }
  return daysFromCivil(year, month, day);
}

/** Strict local-date validation; invalid input throws `RangeError` naming argument and value. */
export function localDateDayNumber(value: string, argument: string): number {
  const day = dayNumberFromString(value);
  if (day === null) {
    throw new RangeError(
      `Expected ${argument} to be a real calendar date as YYYY-MM-DD, received ${JSON.stringify(value)}`,
    );
  }
  return day;
}

export function tryLocalDateDayNumber(value: unknown): number | null {
  return typeof value === 'string' ? dayNumberFromString(value) : null;
}

export function addDays(localDate: string, days: number): string {
  const day = localDateDayNumber(localDate, 'localDate');
  const shifted = civilFromDays(day + days);
  return formatCivil(shifted.year, shifted.month, shifted.day);
}

export function daysBetween(startLocalDate: string, endLocalDate: string): number {
  return (
    localDateDayNumber(endLocalDate, 'endLocalDate') -
    localDateDayNumber(startLocalDate, 'startLocalDate')
  );
}

export function weekdayOf(localDate: string): (typeof WEEKDAYS)[number] {
  const day = localDateDayNumber(localDate, 'localDate');
  const index = (((day + 3) % WEEK_DAYS) + WEEK_DAYS) % WEEK_DAYS;
  return WEEKDAYS[index];
}

/** Parse `context.now` (ISO instant with `Z` or `±HH:MM`); its written date is the local date. */
export function parseNow(context: EvaluateContext): ParsedNow {
  const raw: unknown = context.now;
  if (typeof raw !== 'string') {
    throw new RangeError(
      `Expected now to be an ISO-8601 instant with Z or ±HH:MM, received ${JSON.stringify(raw)}`,
    );
  }
  const match = ISO_INSTANT_PATTERN.exec(raw);
  if (match === null) {
    throw new RangeError(
      `Expected now to be an ISO-8601 instant with Z or ±HH:MM, received ${JSON.stringify(raw)}`,
    );
  }
  const localDate = `${match[1]}-${match[2]}-${match[3]}`;
  const day = dayNumberFromString(localDate);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  if (day === null || hour > 23 || minute > 59 || second > 59) {
    throw new RangeError(
      `Expected now to be an ISO-8601 instant with Z or ±HH:MM, received ${JSON.stringify(raw)}`,
    );
  }
  const fraction = match[7] ?? '';
  const milliseconds = fraction.length === 0 ? 0 : Number(`${fraction}000`.slice(0, 3));
  const zone = match[8] ?? 'Z';
  let offsetMinutes = 0;
  if (zone !== 'Z') {
    const offsetHours = Number(zone.slice(1, 3));
    const offsetMins = Number(zone.slice(4, 6));
    if (offsetHours > 23 || offsetMins > 59) {
      throw new RangeError(
        `Expected now to be an ISO-8601 instant with Z or ±HH:MM, received ${JSON.stringify(raw)}`,
      );
    }
    offsetMinutes = (offsetHours * 60 + offsetMins) * (zone.startsWith('+') ? 1 : -1);
  }
  const epochMs =
    day * DAY_MS +
    ((hour * 60 + minute) * 60 + second) * 1000 +
    milliseconds -
    offsetMinutes * 60_000;
  return { localDate, epochMs };
}

/** Midnight epoch of a local date, used for the 48-hour strength/quality arithmetic. */
export function localDateEpochMs(localDate: string): number {
  return localDateDayNumber(localDate, 'localDate') * DAY_MS;
}

export function compareStrings(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  return left > right ? 1 : 0;
}

/* ---------------------------------------------------------------------------------------------
 * Record filters, matching and classification
 * ------------------------------------------------------------------------------------------- */

function isLive(record: { deletedAt?: string | null }): boolean {
  return record.deletedAt === null || record.deletedAt === undefined;
}

/** Live, non-future activities, sorted by local date, start time then id. */
export function sortedActivities(context: EvaluateContext, nowDate: string): DatedActivity[] {
  const raw = context.activities ?? [];
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: DatedActivity[] = [];
  for (const activity of raw) {
    if (!isLive(activity)) {
      continue;
    }
    const day = tryLocalDateDayNumber(activity.localDate);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({ activity, date: activity.localDate, day });
  }
  items.sort(
    (left, right) =>
      left.day - right.day ||
      compareStrings(left.activity.startTime ?? '', right.activity.startTime ?? '') ||
      compareStrings(left.activity.id, right.activity.id),
  );
  return items;
}

/** Live, non-future run reviews, sorted by session date, reviewedAt then id. */
export function sortedRunReviews(context: EvaluateContext, nowDate: string): DatedRunReview[] {
  const raw = context.runReviews ?? [];
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: DatedRunReview[] = [];
  for (const review of raw) {
    if (!isLive(review)) {
      continue;
    }
    const day = tryLocalDateDayNumber(review.sessionDate);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({ review, date: review.sessionDate, day });
  }
  items.sort(
    (left, right) =>
      left.day - right.day ||
      compareStrings(left.review.reviewedAt ?? '', right.review.reviewedAt ?? '') ||
      compareStrings(left.review.id, right.review.id),
  );
  return items;
}

/** All planned sessions with a valid date, sorted by date then id. */
export function plannedSessionEntries(context: EvaluateContext): PlannedSessionEntry[] {
  const weeks = context.plan?.weeks ?? [];
  const entries: PlannedSessionEntry[] = [];
  for (const week of weeks) {
    for (const session of week.sessions ?? []) {
      if (tryLocalDateDayNumber(session.date) === null) {
        continue;
      }
      entries.push({ week, session });
    }
  }
  entries.sort(
    (left, right) =>
      localDateDayNumber(left.session.date, 'session.date') -
        localDateDayNumber(right.session.date, 'session.date') ||
      compareStrings(left.session.id, right.session.id),
  );
  return entries;
}

/** The planned session matched to an activity: explicit id first, then same local date. */
export function matchSessionForActivity(
  activity: Activity,
  entries: readonly PlannedSessionEntry[],
): PlannedSession | null {
  if (activity.plannedSessionId !== null && activity.plannedSessionId !== undefined) {
    const explicit = entries.find((entry) => entry.session.id === activity.plannedSessionId);
    if (explicit !== undefined) {
      return explicit.session;
    }
  }
  const sameDate = entries.find(
    (entry) => entry.session.slot !== 'strength' && entry.session.date === activity.localDate,
  );
  return sameDate === undefined ? null : sameDate.session;
}

export function hasMatchingActivity(
  session: PlannedSession,
  activities: readonly DatedActivity[],
): boolean {
  return activities.some(
    ({ activity }) =>
      activity.plannedSessionId === session.id ||
      (activity.plannedSessionId === null && activity.localDate === session.date),
  );
}

export function isReviewedAsSkipped(
  session: PlannedSession,
  reviews: readonly DatedRunReview[],
): boolean {
  return reviews.some(
    ({ review }) =>
      review.completion === 'skipped' &&
      (review.plannedSessionId === session.id ||
        (review.plannedSessionId === null && review.sessionDate === session.date)),
  );
}

export type SessionClass = 'strength' | 'long' | 'quality' | 'easy';

/**
 * Kind-first session classifier (DR-101 R-01). The session `kind` decides; `slot` is only a
 * fallback for an unrecognised kind label, because the plan template emits easy runs with
 * `slot: 'quality'` (`q-base-strides`: `{ slot: 'quality', kind: 'easy' }`).
 */
export function classifySession(session: PlannedSession): SessionClass {
  const kind = session.kind.trim().toLowerCase();
  if (session.slot === 'strength' || kind.includes('strength')) {
    return 'strength';
  }
  if (kind.includes('long')) {
    return 'long';
  }
  if (QUALITY_KIND_PATTERN.test(kind)) {
    return 'quality';
  }
  if (kind.includes('easy')) {
    return 'easy';
  }
  if (session.slot === 'long') {
    return 'long';
  }
  return session.slot === 'quality' ? 'quality' : 'easy';
}

export function isQualitySession(session: PlannedSession): boolean {
  return classifySession(session) === 'quality';
}

export function isLongSession(session: PlannedSession): boolean {
  return classifySession(session) === 'long';
}

export type ActivityKind = 'easy' | 'long' | 'quality';

/**
 * Classify a run activity from its matched planned session, then its race/test marker.
 * A matched strength session is never a run classification, so it falls through to the
 * note-marker path.
 */
export function classifyActivity(
  activity: Activity,
  entries: readonly PlannedSessionEntry[],
): ActivityKind {
  const matched = matchSessionForActivity(activity, entries);
  if (matched !== null) {
    const sessionClass = classifySession(matched);
    if (sessionClass === 'long') {
      return 'long';
    }
    if (sessionClass === 'quality') {
      return 'quality';
    }
    if (sessionClass === 'easy') {
      return 'easy';
    }
  }
  if (RACE_TEST_MARKER_PATTERN.test(activity.note ?? '')) {
    return 'quality';
  }
  return 'easy';
}

/** Moving pace in seconds per kilometre, or null when the activity lacks usable data. */
export function activityPaceSecPerKm(activity: Activity): number | null {
  if (
    !Number.isFinite(activity.distanceM) ||
    activity.distanceM <= 0 ||
    !Number.isFinite(activity.movingTimeS) ||
    activity.movingTimeS <= 0
  ) {
    return null;
  }
  return activity.movingTimeS / (activity.distanceM / 1000);
}

/** Fastest non-null target pace of a session (seconds per kilometre), else null. */
export function fastestTargetPace(session: PlannedSession): number | null {
  let fastest: number | null = null;
  for (const target of session.targets ?? []) {
    const pace = target.paceSecPerKm;
    if (pace !== null && Number.isFinite(pace) && (fastest === null || pace < fastest)) {
      fastest = pace;
    }
  }
  return fastest;
}

/** Whether `date` lies in the trailing window `[now - days, now]` (both ends inclusive). */
export function isWithinTrailingDays(date: string, nowDate: string, days: number): boolean {
  const difference = daysBetween(date, nowDate);
  return difference >= 0 && difference <= days;
}

/** Whether `date` is strictly in the past and no more than `days` before now (1..days). */
export function isPastWithinDays(date: string, nowDate: string, days: number): boolean {
  const difference = daysBetween(date, nowDate);
  return difference >= 1 && difference <= days;
}

/** The first plan week that starts after `nowDate`, else the first week with a future session. */
export function nextFutureWeekNo(context: EvaluateContext, nowDate: string): number | null {
  const weeks = [...(context.plan?.weeks ?? [])].sort((left, right) => left.weekNo - right.weekNo);
  for (const week of weeks) {
    if (tryLocalDateDayNumber(week.startDate) === null) {
      continue;
    }
    if (daysBetween(nowDate, week.startDate) > 0) {
      return week.weekNo;
    }
  }
  for (const week of weeks) {
    const hasFuture = (week.sessions ?? []).some((session) => {
      const day = tryLocalDateDayNumber(session.date);
      return day !== null && daysBetween(nowDate, session.date) > 0;
    });
    if (hasFuture) {
      return week.weekNo;
    }
  }
  return null;
}

/** Previous (completed) plan weeks, newest first, trimmed to non-recovery weeks. */
export function previousNonRecoveryPlanWeeks(
  context: EvaluateContext,
  nowDate: string,
  count: number,
): PlanWeek[] {
  const weeks = [...(context.plan?.weeks ?? [])]
    .filter((week) => tryLocalDateDayNumber(week.startDate) !== null)
    .sort((left, right) => left.weekNo - right.weekNo);
  const current = weeks.find((week) => {
    const start = localDateDayNumber(week.startDate, 'week.startDate');
    const now = localDateDayNumber(nowDate, 'now');
    return start <= now && now <= start + (WEEK_DAYS - 1);
  });
  let candidates: PlanWeek[];
  if (current !== undefined) {
    candidates = weeks.filter((week) => week.weekNo < current.weekNo);
  } else {
    candidates = weeks.filter((week) => daysBetween(nowDate, week.startDate) <= 0);
  }
  return candidates.filter((week) => !week.isRecovery).slice(-count);
}

/** Heavy lower-body strength: template A, or a non-skipped lower-body exercise pattern. */
export function isHeavyLegStrength(session: StrengthSession): boolean {
  const completed = (session.exercises ?? []).filter((exercise) => !exercise.skipped);
  const hasLowerBody = completed.some(
    (exercise) =>
      LOWER_BODY_PATTERN.test(exercise.exerciseId.toLowerCase()) ||
      LOWER_BODY_PATTERN.test(exercise.name.toLowerCase()),
  );
  if (hasLowerBody) {
    return true;
  }
  return (
    session.template === 'A' && (session.exercises ?? []).every((exercise) => !exercise.skipped)
  );
}

export function sortedStrengthSessions(
  context: EvaluateContext,
  nowDate: string,
): Array<{ session: StrengthSession; date: string; day: number }> {
  const raw = context.strength?.sessions ?? [];
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: Array<{ session: StrengthSession; date: string; day: number }> = [];
  for (const session of raw) {
    if (!isLive(session)) {
      continue;
    }
    const day = tryLocalDateDayNumber(session.date);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({ session, date: session.date, day });
  }
  items.sort(
    (left, right) => left.day - right.day || compareStrings(left.session.id, right.session.id),
  );
  return items;
}

/**
 * Follow-ups linked to a strength session through its strength review (DR-101 R-02): link (a)
 * when the review and the logged session name the same planned strength session id, link (b)
 * when the review carries no planned id and shares the logged session's local date and
 * template. The logged `StrengthSession.id` is never a review's `plannedSessionId`.
 */
export function followUpsForStrengthSession(
  context: EvaluateContext,
  session: StrengthSession,
): NextDayFollowUp[] {
  const plannedSessionId = session.plannedSessionId;
  const reviews = (context.strength?.reviews ?? []).filter(
    (review): review is StrengthReview =>
      isLive(review) &&
      ((plannedSessionId !== null && review.plannedSessionId === plannedSessionId) ||
        (review.plannedSessionId === null &&
          review.date === session.date &&
          review.template === session.template)),
  );
  if (reviews.length === 0) {
    return [];
  }
  const ids = new Set(reviews.map((review) => review.id));
  const followUps = (context.strength?.followUps ?? [])
    .filter((followUp) => isLive(followUp) && ids.has(followUp.strengthReviewId))
    .slice()
    .sort(
      (left, right) => compareStrings(left.date, right.date) || compareStrings(left.id, right.id),
    );
  return followUps;
}

/** The calibrated easy-HR ceiling (DR-97): restingHr (default 60) + 0.75 x (maxHr - restingHr). */
export function easyHrCeiling(profile: FitnessProfile): number | null {
  const maxHr = profile.maxHr;
  if (typeof maxHr !== 'number' || !Number.isFinite(maxHr) || maxHr <= 0) {
    return null;
  }
  const restingHr =
    typeof profile.restingHr === 'number' && Number.isFinite(profile.restingHr)
      ? profile.restingHr
      : RULE_THRESHOLDS.restingHrDefault;
  return restingHr + RULE_THRESHOLDS.easyHrFraction * (maxHr - restingHr);
}

export function isRaceOrTestSession(session: PlannedSession): boolean {
  return RACE_TEST_PATTERN.test(session.kind.toLowerCase());
}

export function hasRaceOrTestMarker(activity: Activity, session: PlannedSession | null): boolean {
  if (RACE_TEST_MARKER_PATTERN.test(activity.note ?? '')) {
    return true;
  }
  return session !== null && RACE_TEST_MARKER_PATTERN.test(session.title);
}

/* ---------------------------------------------------------------------------------------------
 * Advice / draft builders and deterministic ordering
 * ------------------------------------------------------------------------------------------- */

function boundText(message: string): string {
  return message.length <= MAX_ADVICE_LENGTH ? message : message.slice(0, MAX_ADVICE_LENGTH);
}

export function makeAdvice(
  rule: Rule,
  severity: RuleSeverity,
  message: string,
  date: string,
  plannedSessionId: string | null = null,
  activityId: string | null = null,
): EngineAdvice {
  return {
    ruleId: rule.id,
    severity,
    message: boundText(message),
    why: rule.why,
    date,
    plannedSessionId,
    activityId,
  };
}

export function makeDraft(
  rule: Rule,
  type: AdjustmentDraft['type'],
  params: AdjustmentDraft['params'],
  reason: string,
  targetWeekNo: number | null,
  targetSessionId: string | null = null,
): AdjustmentDraft {
  const boundedReason = boundText(reason);
  return {
    type,
    params,
    reason: boundedReason,
    ruleId: rule.id,
    source: 'engine',
    targetWeekNo,
    targetSessionId,
  };
}

export function finalizeResult(
  advice: readonly EngineAdvice[],
  adjustments: readonly AdjustmentDraft[],
): RuleResult {
  const sortedAdvice = [...advice].sort(
    (left, right) =>
      compareStrings(left.date, right.date) ||
      compareStrings(left.plannedSessionId ?? '', right.plannedSessionId ?? '') ||
      compareStrings(left.activityId ?? '', right.activityId ?? '') ||
      compareStrings(left.message, right.message),
  );
  const sortedAdjustments = [...adjustments].sort(
    (left, right) =>
      compareStrings(left.type, right.type) ||
      (left.targetWeekNo ?? 0) - (right.targetWeekNo ?? 0) ||
      compareStrings(left.targetSessionId ?? '', right.targetSessionId ?? '') ||
      compareStrings(left.reason, right.reason),
  );
  return { advice: sortedAdvice, adjustments: sortedAdjustments };
}

export function emptyResult(): RuleResult {
  return { advice: [], adjustments: [] };
}

export function formatPace(secondsPerKm: number): string {
  const rounded = Math.round(secondsPerKm);
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}/km`;
}

export function formatDuration(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}
