import {
  createUlid,
  isoDateTimeSchema,
  nextDayFollowUpSchema,
  type NextDayArea,
  type NextDayFollowUp,
  type StrengthReview,
} from '@coach/shared';

import { zonedInstantFromLocalDate } from '../pending';

/**
 * The next-morning follow-up rules (Review §3.4, REQ-F04-3, AC-F04-3).
 *
 * A follow-up is due from the **next local day** after a saved strength review through the end
 * of **72 hours** after `reviewedAt` (the only instant the record carries; recorded in the card).
 * It disappears at/after 72 h, is skipped when a non-deleted `NextDayFollowUp` already exists for
 * that review, and the due list is ordered oldest first.
 *
 * Everything is pure: `now` and `timeZone` are arguments, nothing reads the wall clock and
 * nothing is stored. An invalid instant or timezone is a `RangeError`, never a silent fallback.
 */

/** The follow-up window length: 72 hours after `reviewedAt` (Review §3.4, §7C). */
export const FOLLOW_UP_WINDOW_HOURS = 72;

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

/** One follow-up that is due right now. */
export interface DueFollowUp {
  readonly strengthReviewId: string;
  /** The first instant it is due: local midnight of the next local day after `reviewedAt`. */
  readonly dueFrom: string;
  /** The instant it stops being due: `reviewedAt` + 72 h (exclusive). */
  readonly dueUntil: string;
  /** The reviewed session's local date (`YYYY-MM-DD`). */
  readonly sessionDate: string;
}

export interface DeriveDueFollowUpsInput {
  readonly strengthReviews: readonly StrengthReview[];
  readonly followUps: readonly NextDayFollowUp[];
  readonly now: string;
  readonly timeZone: string;
}

/** The UTC instant of `instant` as milliseconds; throws RangeError when it is not a real instant. */
function parseInstantMs(instant: string, name: string): number {
  if (!isoDateTimeSchema.safeParse(instant).success) {
    throw new RangeError(
      `${name}: expected a UTC ISO-8601 instant ending in Z, for example 2026-12-06T05:30:00.000Z`,
    );
  }

  return Date.parse(instant);
}

/** A date formatter for the given IANA zone; an unknown zone is a RangeError. */
function createDateFormatter(timeZone: string): Intl.DateTimeFormat {
  if (typeof timeZone !== 'string' || timeZone.trim() === '') {
    throw new RangeError('Expected an IANA timezone name, for example Asia/Jakarta');
  }

  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    throw new RangeError(`Unknown IANA timezone: ${timeZone}`);
  }
}

/**
 * The local calendar date (`YYYY-MM-DD`) of a UTC instant in the given zone.
 *
 * @throws {RangeError} when the instant or the timezone is invalid.
 */
export function localDateInTimeZone(instant: string, timeZone: string): string {
  const ms = parseInstantMs(instant, 'instant');
  const formatter = createDateFormatter(timeZone);

  return formatLocalDate(formatter, ms);
}

function formatLocalDate(formatter: Intl.DateTimeFormat, instantMs: number): string {
  const parts = formatter.formatToParts(new Date(instantMs));
  const year = partValue(parts, 'year');
  const month = partValue(parts, 'month');
  const day = partValue(parts, 'day');

  return `${year}-${month}-${day}`;
}

function partValue(parts: readonly Intl.DateTimeFormatPart[], type: string): string {
  const part = parts.find((candidate) => candidate.type === type);

  if (part === undefined) {
    throw new RangeError(`The formatter did not produce a ${type} part`);
  }

  return part.value;
}

/** The calendar date one day after `date` (`YYYY-MM-DD`), across months and leap days. */
function nextLocalDate(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const day = Number(date.slice(8, 10));
  const nextMs = Date.UTC(year, month - 1, day) + MS_PER_DAY;

  return new Date(nextMs).toISOString().slice(0, 10);
}

/**
 * The follow-ups due at `now` (REQ-F04-3, AC-F04-3).
 *
 * Pure and deterministic: the input is never mutated, the clock and zone are arguments, an
 * invalid instant/zone throws RangeError, tombstoned reviews and follow-ups are ignored, and the
 * older review comes first (`dueFrom`, then `strengthReviewId` for a total order).
 */
export function deriveDueFollowUps(input: DeriveDueFollowUpsInput): readonly DueFollowUp[] {
  const nowMs = parseInstantMs(input.now, 'now');
  const formatter = createDateFormatter(input.timeZone);
  const answered = new Set<string>();

  for (const followUp of input.followUps) {
    if (
      followUp.deletedAt === null &&
      typeof followUp.strengthReviewId === 'string' &&
      followUp.strengthReviewId !== ''
    ) {
      answered.add(followUp.strengthReviewId);
    }
  }

  const due: DueFollowUp[] = [];

  for (const review of input.strengthReviews) {
    if (review.deletedAt !== null || answered.has(review.id)) {
      continue;
    }

    const reviewedAtMs = parseInstantMs(review.reviewedAt, 'reviewedAt');
    const reviewedDate = formatLocalDate(formatter, reviewedAtMs);
    const dueFrom = zonedInstantFromLocalDate(nextLocalDate(reviewedDate), '00:00', input.timeZone);
    const dueUntil = new Date(reviewedAtMs + FOLLOW_UP_WINDOW_HOURS * MS_PER_HOUR).toISOString();
    const dueFromMs = Date.parse(dueFrom);
    const dueUntilMs = Date.parse(dueUntil);

    if (nowMs < dueFromMs || nowMs >= dueUntilMs) {
      continue;
    }

    due.push(
      Object.freeze({
        strengthReviewId: review.id,
        dueFrom,
        dueUntil,
        sessionDate: review.date,
      }),
    );
  }

  due.sort(compareDue);

  return Object.freeze(due);
}

/** Oldest first: by `dueFrom`, then `strengthReviewId` so the order is total. */
function compareDue(left: DueFollowUp, right: DueFollowUp): number {
  if (left.dueFrom !== right.dueFrom) {
    return left.dueFrom < right.dueFrom ? -1 : 1;
  }

  if (left.strengthReviewId === right.strengthReviewId) {
    return 0;
  }

  return left.strengthReviewId < right.strengthReviewId ? -1 : 1;
}

/** One form issue: the offending path and a readable message (never shown verbatim). */
export interface FollowUpIssue {
  readonly path: string;
  readonly message: string;
}

export interface NextDayFollowUpBuildInput {
  readonly review: StrengthReview;
  readonly legSoreness: number | null;
  readonly areas?: readonly NextDayArea[];
  readonly now: string;
  readonly timeZone: string;
  readonly previous?: NextDayFollowUp | null;
}

export interface NextDayFollowUpBuildResult {
  readonly followUp: NextDayFollowUp | null;
  readonly errors: readonly FollowUpIssue[];
}

/**
 * The stored `NextDayFollowUp` of an answer (Review §3.4, §5; REQ-F04-4).
 *
 * The local `date` is the date of the injected `now` in `timeZone`, the envelope clock is `now`,
 * and the record is validated by the shared `nextDayFollowUpSchema`. Nothing is invented: an
 * unanswered `legSoreness` or an out-of-range value is refused by the schema, not repaired.
 */
export function buildNextDayFollowUp(input: NextDayFollowUpBuildInput): NextDayFollowUpBuildResult {
  try {
    const nowMs = parseInstantMs(input.now, 'now');
    const date = localDateInTimeZone(input.now, input.timeZone);
    const areas = input.areas ?? [];

    const candidate = {
      id: input.previous?.id ?? stableRecordId(`next-day-follow-up:${input.review.id}`, nowMs),
      schemaVersion: 1,
      createdAt: input.previous?.createdAt ?? input.now,
      updatedAt: input.now,
      deletedAt: null,
      strengthReviewId: input.review.id,
      date,
      legSoreness: input.legSoreness,
      ...(areas.length === 0 ? {} : { areas: [...areas] }),
    };
    const parsed = nextDayFollowUpSchema.safeParse(candidate);

    if (!parsed.success) {
      return {
        followUp: null,
        errors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      };
    }

    return { followUp: parsed.data, errors: [] };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'the follow-up could not be built';

    return { followUp: null, errors: [{ path: 'form', message: message.slice(0, 200) }] };
  }
}

/** FNV-1a constants for the deterministic ULID byte source below (DR-15: bytes are a parameter). */
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** A deterministic record id: the ULID bytes are derived from the seed, never drawn randomly. */
function stableRecordId(seed: string, nowMs: number): string {
  if (!Number.isFinite(nowMs)) {
    throw new RangeError('Expected a UTC ISO-8601 instant to derive the record id from');
  }

  return createUlid(nowMs, seededBytes(seed));
}

function seededBytes(seed: string): (count: number) => Uint8Array {
  return (count: number): Uint8Array => {
    const bytes = new Uint8Array(count);
    const length = seed.length === 0 ? 1 : seed.length;
    let hash = FNV_OFFSET_BASIS;

    for (let index = 0; index < count; index += 1) {
      hash = Math.imul(hash ^ seed.charCodeAt(index % length), FNV_PRIME) >>> 0;
      bytes[index] = hash & 0xff;
    }

    return bytes;
  };
}
