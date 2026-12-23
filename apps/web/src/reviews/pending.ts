import {
  REVIEW_CONFIG,
  computeLateByHours,
  isoDateTimeSchema,
  isValidLocalDate,
  isLateReview,
  type PlannedSession,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

/**
 * The pending-review derivation (REQ-F01-5, DR-87).
 *
 * Everything here is pure: the clock instant and the IANA zone are arguments, nothing is read
 * from the environment, nothing is stored, and the input is never mutated (the sessions and the
 * reviews are copied into a fresh, frozen result).
 *
 * The anchors of DR-87:
 *
 * - a session is **pending** from the local `00:00` of its date until that instant plus
 *   `REVIEW_CONFIG.lateReviewMaxDays` (7) days;
 * - the review is **late** after the session's local `12:00` anchor plus
 *   `REVIEW_CONFIG.lateAfterHours` (12 hours) — exactly 12 hours is not late, one millisecond more
 *   is. `PlannedSession` carries no time of day, so the noon anchor is the recorded default (one
 *   function, owner overridable);
 * - a session is excluded once a run **or** strength review exists for its `plannedSessionId`;
 *   tombstoned reviews (`deletedAt !== null`) are ignored, so deleting a review makes it pending
 *   again. Future sessions are excluded by the same window test.
 */

/** The two review kinds a planned session can ask for. */
export type ReviewKind = 'run' | 'strength';

/** The only two wall-clock anchors this module uses (DR-87). */
export type ReviewAnchorTime = '00:00' | '12:00';

/** One pending review: what the Home card renders and what the review screens open. */
export interface PendingReview {
  readonly plannedSessionId: string;
  /** The session title, rendered as text (never as markup). */
  readonly title: string;
  readonly kind: ReviewKind;
  /** The session's local calendar date (`YYYY-MM-DD`). */
  readonly sessionDate: string;
  /** The session's local-noon anchor as a UTC ISO-8601 instant (DR-87). */
  readonly dueInstant: string;
  /** Hours between the anchor and `now`, >= 0 and rounded to two decimals (shared helper). */
  readonly lateByHours: number;
  /**
   * True only when `now` is strictly more than `REVIEW_CONFIG.lateAfterHours` past `dueInstant`,
   * measured on the exact instant (so exactly 12 h is not late and 1 ms later is).
   */
  readonly isLate: boolean;
}

/** The derivation input: the sessions, the stored reviews, the clock instant and the zone. */
export interface PendingReviewInput {
  readonly sessions: readonly PlannedSession[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  /** A UTC ISO-8601 instant with milliseconds, from the injected seam clock. */
  readonly now: string;
  readonly timeZone: string;
}

/** The pending window opens at the session's local midnight (DR-87). */
const PENDING_WINDOW_START_TIME: ReviewAnchorTime = '00:00';

/** The late label and the stored `lateByHours` are both anchored on local noon (DR-87). */
const LATE_ANCHOR_TIME: ReviewAnchorTime = '12:00';

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;

const LOCAL_DATE_MESSAGE = 'Expected a real calendar date as YYYY-MM-DD, for example 2026-12-06';
const ZONE_MESSAGE = 'Expected an IANA timezone name, for example Asia/Jakarta';
const ANCHOR_TIME_MESSAGE = 'Expected the local anchor time 00:00 or 12:00';
const NOW_MESSAGE =
  'Expected `now` as a UTC ISO-8601 instant with milliseconds, for example 2026-12-06T05:30:00.000Z';

/**
 * The instant of `time` on the local calendar day `date` in `timeZone`, as a UTC ISO-8601
 * instant with milliseconds.
 *
 * `Intl` gives the zone offset of an instant, not of a wall-clock time, so the conversion runs in
 * two passes: the wall-clock components are treated as UTC, the zone offset at that guess is
 * subtracted, and the offset at the result is subtracted once more. That second pass is what makes
 * a DST boundary land on the written wall-clock time instead of an hour off.
 *
 * Pure: no clock, no I/O. Timezones are read from `Intl`, the zone is an argument.
 *
 * @throws {RangeError} when `date` is not a real calendar date, when `time` is not one of the two
 * anchors, or when `timeZone` is not a known IANA zone.
 */
export function zonedInstantFromLocalDate(
  date: string,
  time: ReviewAnchorTime,
  timeZone: string,
): string {
  const formatter = createZoneFormatter(timeZone);

  return new Date(zonedInstantMs(date, time, formatter)).toISOString();
}

/**
 * The pending reviews of the given sessions, ordered by `dueInstant` descending and then by
 * `plannedSessionId`, so the Home card is deterministic.
 *
 * @throws {RangeError} when `now` is not a valid UTC instant or `timeZone` is unknown.
 */
export function derivePendingReviews(input: PendingReviewInput): readonly PendingReview[] {
  const nowMs = parseNowMs(input.now);
  // Validated once even when there is no session, so an unknown zone never passes silently.
  const formatter = createZoneFormatter(input.timeZone);
  const reviewed = reviewedSessionIds(input.runReviews, input.strengthReviews);
  const windowMs = REVIEW_CONFIG.lateReviewMaxDays * MS_PER_DAY;
  const pending: PendingReview[] = [];

  for (const session of input.sessions) {
    if (reviewed.has(session.id)) {
      continue;
    }

    const windowStartMs = zonedInstantMs(session.date, PENDING_WINDOW_START_TIME, formatter);

    if (nowMs < windowStartMs || nowMs >= windowStartMs + windowMs) {
      continue;
    }

    const dueMs = zonedInstantMs(session.date, LATE_ANCHOR_TIME, formatter);
    const dueInstant = new Date(dueMs).toISOString();
    // `lateByHours` is the stored, two-decimal value (shared helper). The `late` label is decided
    // on the exact difference, so one millisecond past `lateAfterHours` is already late and exactly
    // `lateAfterHours` is not.
    const lateByHours = computeLateByHours(dueInstant, input.now);
    const exactLateByHours = (nowMs - dueMs) / MS_PER_HOUR;

    pending.push(
      Object.freeze({
        plannedSessionId: session.id,
        title: session.title,
        kind: session.slot === 'strength' ? 'strength' : 'run',
        sessionDate: session.date,
        dueInstant,
        lateByHours,
        isLate: isLateReview(exactLateByHours),
      }),
    );
  }

  pending.sort(comparePending);

  return Object.freeze(pending);
}

/** How many reviews the Home badge announces: one per pending session. */
export function countPendingReviews(pending: readonly PendingReview[]): number {
  return pending.length;
}

/** The `plannedSessionId`s that already carry a live run or strength review. */
function reviewedSessionIds(
  runReviews: readonly RunReview[],
  strengthReviews: readonly StrengthReview[],
): ReadonlySet<string> {
  const reviewed = new Set<string>();

  for (const review of [...runReviews, ...strengthReviews]) {
    if (review.deletedAt === null && review.plannedSessionId !== null) {
      reviewed.add(review.plannedSessionId);
    }
  }

  return reviewed;
}

/** Newest anchor first; equal anchors fall back to the id so the order is total. */
function comparePending(left: PendingReview, right: PendingReview): number {
  if (left.dueInstant !== right.dueInstant) {
    return left.dueInstant < right.dueInstant ? 1 : -1;
  }

  if (left.plannedSessionId === right.plannedSessionId) {
    return 0;
  }

  return left.plannedSessionId < right.plannedSessionId ? -1 : 1;
}

/** The instant of one anchor, in milliseconds, with the formatter built once per call site. */
function zonedInstantMs(
  date: string,
  time: ReviewAnchorTime,
  formatter: Intl.DateTimeFormat,
): number {
  const [year, month, day] = parseLocalDate(date);
  const [hour, minute] = parseAnchorTime(time);
  const wallMs = utcMs(year, month, day, hour, minute);
  const firstPassMs = wallMs - zoneOffsetMs(formatter, wallMs);

  return wallMs - zoneOffsetMs(formatter, firstPassMs);
}

/** The written `YYYY-MM-DD` components, checked against the real Gregorian calendar. */
function parseLocalDate(date: string): readonly [number, number, number] {
  if (typeof date !== 'string' || !isValidLocalDate(date)) {
    throw new RangeError(LOCAL_DATE_MESSAGE);
  }

  return [Number(date.slice(0, 4)), Number(date.slice(5, 7)), Number(date.slice(8, 10))];
}

/** The written `HH:MM` anchor components: only the two DR-87 anchors exist. */
function parseAnchorTime(time: ReviewAnchorTime): readonly [number, number] {
  if (time !== PENDING_WINDOW_START_TIME && time !== LATE_ANCHOR_TIME) {
    throw new RangeError(ANCHOR_TIME_MESSAGE);
  }

  return [Number(time.slice(0, 2)), Number(time.slice(3, 5))];
}

/**
 * `Intl` with an explicit zone, Gregorian calendar and latin digits, so the host `TZ` and the host
 * locale cannot change the answer. An unknown or empty zone is a `RangeError`, never a fallback.
 */
function createZoneFormatter(timeZone: string): Intl.DateTimeFormat {
  if (typeof timeZone !== 'string' || timeZone.trim() === '') {
    throw new RangeError(ZONE_MESSAGE);
  }

  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    throw new RangeError(`Unknown IANA timezone: ${timeZone}`);
  }
}

/**
 * The zone offset (milliseconds east of UTC) the zone had at `instantMs`, from the wall-clock
 * components `Intl` reports. Every instant reaching this helper is whole-second aligned, so the
 * offset is exact.
 */
function zoneOffsetMs(formatter: Intl.DateTimeFormat, instantMs: number): number {
  const parts = formatter.formatToParts(new Date(instantMs));
  const wallMs = utcMs(
    Number(partValue(parts, 'year')),
    Number(partValue(parts, 'month')),
    Number(partValue(parts, 'day')),
    Number(partValue(parts, 'hour')),
    Number(partValue(parts, 'minute')),
    Number(partValue(parts, 'second')),
  );

  return wallMs - instantMs;
}

function partValue(parts: readonly Intl.DateTimeFormatPart[], type: string): string {
  const part = parts.find((candidate) => candidate.type === type);

  if (part === undefined) {
    throw new RangeError(`The formatter did not produce a ${type} part`);
  }

  return part.value;
}

/** UTC milliseconds of the given components, `setUTCFullYear` first so years 0-99 stay literal. */
function utcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);

  return date.getTime();
}

/** The injected seam instant, validated with the shared UTC-instant schema. */
function parseNowMs(now: string): number {
  if (isoDateTimeSchema.safeParse(now).success === false) {
    throw new RangeError(NOW_MESSAGE);
  }

  return Date.parse(now);
}
