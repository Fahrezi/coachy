import {
  RECORD_SCHEMA_VERSION,
  createUlid,
  isValidLocalDate,
  weeklyReviewSchema,
  type ChallengeId,
  type WeeklyReview,
} from '@coach/shared';

import type { AppServices } from '../app/services';
import { weekdayIndexMondayFirst } from '../onboarding/dates';

/**
 * The optional Sunday weekly review (REQ-F04-8): a pure due predicate and one validated save.
 *
 * `weeklyReviewDue(localDate, existing)` is true only on a Sunday when no live `WeeklyReview`
 * exists for that ISO week (the record's `weekNo` carries the ISO week number, 1-53, the only
 * week key the frozen Phase 7 schema has). `saveWeeklyReview` validates the input with
 * `weeklyReviewSchema` and writes exactly one record to `weeklyReviews`; a refusal throws before
 * any write, so nothing partial ever reaches storage.
 */
export interface WeeklyReviewInput {
  readonly weekNo: number;
  readonly energy: number;
  readonly motivation: number;
  readonly sleepAvg?: number;
  readonly stress?: number;
  readonly topChallenge?: ChallengeId;
  readonly note?: string;
}

const NOTE_MAX = 200;

/** The ISO week number (1-53) of a local calendar date, UTC-only. */
export function isoWeekNumber(localDate: string): number {
  const date = new Date(`${localDate}T00:00:00.000Z`);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);

  return Math.ceil(((date.getTime() - yearStart) / 86_400_000 + 1) / 7);
}

/** True when the local date is a valid Sunday without a live weekly review for that ISO week. */
export function weeklyReviewDue(localDate: string, existing: readonly WeeklyReview[]): boolean {
  if (!isValidLocalDate(localDate)) {
    return false;
  }

  if (weekdayIndexMondayFirst(localDate) !== 6) {
    return false;
  }

  const weekNo = isoWeekNumber(localDate);

  return !existing.some((review) => review.deletedAt === null && review.weekNo === weekNo);
}

function newRecordId(nowIso: string): string {
  return createUlid(Date.parse(nowIso), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );
}

/** Validate and write one `WeeklyReview` record to `weeklyReviews`. */
export async function saveWeeklyReview(
  services: AppServices,
  input: WeeklyReviewInput,
): Promise<WeeklyReview> {
  const now = services.now();
  const note = input.note === undefined ? undefined : input.note.slice(0, NOTE_MAX);
  const candidate = {
    id: newRecordId(now),
    schemaVersion: RECORD_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    weekNo: input.weekNo,
    energy: input.energy,
    motivation: input.motivation,
    ...(input.sleepAvg === undefined ? {} : { sleepAvg: input.sleepAvg }),
    ...(input.stress === undefined ? {} : { stress: input.stress }),
    ...(input.topChallenge === undefined ? {} : { topChallenge: input.topChallenge }),
    ...(note === undefined ? {} : { note }),
  };
  const parsed = weeklyReviewSchema.parse(candidate);

  await services.adapter.write('weeklyReviews', parsed);

  return parsed;
}
