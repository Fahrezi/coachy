/**
 * Readiness status of Review §6.1 (Phase 08 F03; DR-97 item 7).
 *
 * `computeReadiness(context)` folds the recent reviews, next-day follow-ups and running load
 * into one of the three states `green` / `amber` / `red` plus the reasons that produced it:
 *
 * - **red** — derived `pain` in a run or strength review of the last `painWindowDays` days, or
 *   `feltStrength <= lowFeel` with RPE at least `lowFeelRunRpeDelta` above the expected RPE in
 *   `lowFeelRunMinCount` of the last `lowFeelRunWindow` runs, or next-day `legSoreness` at
 *   `soreRed` on `soreRedConsecutive` consecutive follow-ups;
 * - **amber** (when not red) — a `niggle` in the last `niggleWindowDays` days, or
 *   `feltStrength <= lowFeel` on any of the last `lowFeelStreak` reviews, or next-day soreness
 *   at `soreAmberMin` or more after strength, or a 7-day / 28-day load ratio above
 *   `loadRatioAmber`, or `tank === 'empty'` on an easy run in the last `emptyTankWindowDays`
 *   days;
 * - **green** — otherwise, with no reasons.
 *
 * Every number is read from `ENGINE_CONFIG` (which re-exposes the shared `REVIEW_CONFIG`); the
 * few review-series numbers Review §6.2 leaves outside both objects live once in the frozen
 * `REVIEW_SERIES_THRESHOLDS` below. Pure: no clock read (the injected `now` is the only time
 * input), no host timezone, no randomness, no I/O, and the context is never mutated. The reason
 * order is the fixed arm order above, so equal input always yields a deep-equal result.
 */
import { derivePainLevel } from '@coach/shared';
import type { PainEntry, PainLabel, PlannedSession } from '@coach/shared';

import { ENGINE_CONFIG } from './config';
import {
  classifySession,
  compareStrings,
  daysBetween,
  isRaceOrTestSession,
  isWithinTrailingDays,
  localDateDayNumber,
  parseNow,
  plannedSessionEntries,
  tryLocalDateDayNumber,
} from './rules/rule-helpers';
import type { PlannedSessionEntry } from './rules/rule-helpers';
import type { EvaluateContext, ReadinessReason, ReadinessResult } from './types';

/** Longest readiness reason accepted, in characters (same bound as rule advice). */
const MAX_REASON_LENGTH = 400;

/**
 * Review-series numbers Review §6.2 leaves outside `REVIEW_CONFIG` and `ENGINE_CONFIG`
 * (F03-owned single edit point, same pattern as F02's `RULE_THRESHOLDS` in `rule-helpers.ts`).
 * Numbers that do exist in the shared config are read from `ENGINE_CONFIG` instead of repeated
 * here.
 */
export const REVIEW_SERIES_THRESHOLDS = Object.freeze({
  /** R15: severity rising across this many consecutive reviews in the same area. */
  severityRiseReviews: 3,
  /** R17: the same completion reason on this many skipped or shortened sessions. */
  skipCount: 3,
  /** R17: the four-week look-back window, in days. */
  skipWindowDays: 4 * 7,
  /** R17: `repeat_week` only when this many key (quality or long) sessions were missed. */
  missedKeySessions: 2,
  /** R22: `feltStrength <= lowFeel` on this many consecutive reviews. */
  lowFeelConsecutive: 3,
});

/** One run or strength review projected onto the fields the readiness and R15-R22 code reads. */
export interface ReadinessReview {
  readonly id: string;
  readonly source: 'run' | 'strength';
  readonly date: string;
  readonly day: number;
  readonly feltStrength: number | null;
  readonly rpe: number | null;
  readonly painLevel: PainLabel;
  readonly painEntries: readonly PainEntry[];
  readonly tank: string | null;
  readonly challenges: readonly string[];
  readonly completion: string | null;
  readonly completionReason: string | null;
  readonly plannedSessionId: string | null;
  readonly activityId: string | null;
  readonly legSoreness: number | null;
}

/** One next-day soreness answer (a strength follow-up or a run review's leg soreness). */
export interface SorenessObservation {
  readonly id: string;
  readonly date: string;
  readonly day: number;
  readonly soreness: number;
}

function isLive(record: { deletedAt?: string | null }): boolean {
  return record.deletedAt === null || record.deletedAt === undefined;
}

function bounded(message: string): string {
  return message.length <= MAX_REASON_LENGTH ? message : message.slice(0, MAX_REASON_LENGTH);
}

function reason(code: string, message: string): ReadinessReason {
  return { code, message: bounded(message) };
}

/**
 * The conservative pain level of one review: the derived level of its entries, with a stored
 * `pain` level kept as pain when the entries are missing (defensive, never loosens a red).
 */
function painLevelOf(entries: readonly PainEntry[], stored: PainLabel | undefined): PainLabel {
  const derived = derivePainLevel(entries);
  if (derived === 'none' && stored === 'pain') {
    return 'pain';
  }
  return derived;
}

/**
 * Live, non-future run and strength reviews of the context, ordered by session date then `id`
 * (DR-97: the deterministic "consecutive" ordering key), projected onto `ReadinessReview`.
 */
export function collectReadinessReviews(
  context: EvaluateContext,
  nowDate: string,
): ReadinessReview[] {
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: ReadinessReview[] = [];

  for (const review of context.runReviews ?? []) {
    if (!isLive(review)) {
      continue;
    }
    const day = tryLocalDateDayNumber(review.sessionDate);
    if (day === null || day > nowDay) {
      continue;
    }
    const entries: readonly PainEntry[] = Array.isArray(review.pain) ? [...review.pain] : [];
    items.push({
      id: review.id,
      source: 'run',
      date: review.sessionDate,
      day,
      feltStrength: typeof review.feltStrength === 'number' ? review.feltStrength : null,
      rpe: typeof review.rpe === 'number' ? review.rpe : null,
      painLevel: painLevelOf(entries, review.painLevel),
      painEntries: entries,
      tank: review.tank ?? null,
      challenges: Array.isArray(review.challenges) ? [...review.challenges] : [],
      completion: review.completion ?? null,
      completionReason: review.completionReason ?? null,
      plannedSessionId: review.plannedSessionId ?? null,
      activityId: review.activityId ?? null,
      legSoreness: typeof review.legSoreness === 'number' ? review.legSoreness : null,
    });
  }

  for (const review of context.strength?.reviews ?? []) {
    if (!isLive(review)) {
      continue;
    }
    const day = tryLocalDateDayNumber(review.date);
    if (day === null || day > nowDay) {
      continue;
    }
    const entries: readonly PainEntry[] = Array.isArray(review.pain) ? [...review.pain] : [];
    items.push({
      id: review.id,
      source: 'strength',
      date: review.date,
      day,
      feltStrength: typeof review.strengthFeel === 'number' ? review.strengthFeel : null,
      rpe: typeof review.rpe === 'number' ? review.rpe : null,
      painLevel: painLevelOf(entries, review.painLevel),
      painEntries: entries,
      tank: null,
      challenges: [],
      completion: null,
      completionReason: null,
      plannedSessionId: review.plannedSessionId ?? null,
      activityId: null,
      legSoreness: null,
    });
  }

  items.sort(
    (left, right) =>
      left.day - right.day ||
      compareStrings(left.id, right.id) ||
      compareStrings(left.source, right.source),
  );
  return items;
}

/** The planned session a run review belongs to: explicit id first, then the same local date. */
export function matchedSessionForReview(
  review: ReadinessReview,
  entries: readonly PlannedSessionEntry[],
): PlannedSession | null {
  if (review.plannedSessionId !== null) {
    const explicit = entries.find((entry) => entry.session.id === review.plannedSessionId);
    if (explicit !== undefined) {
      return explicit.session;
    }
  }
  const sameDate = entries.find(
    (entry) => entry.session.slot !== 'strength' && entry.session.date === review.date,
  );
  return sameDate === undefined ? null : sameDate.session;
}

/** The DR-97 expected RPE of a review's planned session kind; unmatched reviews use the default. */
export function expectedRpeForReview(
  review: ReadinessReview,
  entries: readonly PlannedSessionEntry[],
): number {
  const expected = ENGINE_CONFIG.expectedRpe;
  const matched = matchedSessionForReview(review, entries);
  if (matched === null) {
    return expected.default;
  }
  if (isRaceOrTestSession(matched)) {
    return expected.race;
  }
  const sessionClass = classifySession(matched);
  if (sessionClass === 'long') {
    return expected.long;
  }
  if (sessionClass === 'quality') {
    return expected.quality;
  }
  if (sessionClass === 'easy') {
    return expected.easy;
  }
  return expected.default;
}

/** Live, non-future next-day soreness answers ordered by date then id. */
export function sorenessObservations(
  context: EvaluateContext,
  nowDate: string,
): SorenessObservation[] {
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: SorenessObservation[] = [];

  for (const followUp of context.strength?.followUps ?? []) {
    if (!isLive(followUp)) {
      continue;
    }
    const day = tryLocalDateDayNumber(followUp.date);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({
      id: followUp.id,
      date: followUp.date,
      day,
      soreness: followUp.legSoreness,
    });
  }

  for (const review of context.runReviews ?? []) {
    if (!isLive(review)) {
      continue;
    }
    if (typeof review.legSoreness !== 'number') {
      continue;
    }
    const day = tryLocalDateDayNumber(review.sessionDate);
    if (day === null || day > nowDay) {
      continue;
    }
    items.push({
      id: review.id,
      date: review.sessionDate,
      day,
      soreness: review.legSoreness,
    });
  }

  items.sort((left, right) => left.day - right.day || compareStrings(left.id, right.id) || 0);
  return items;
}

function isEasyRunReview(
  review: ReadinessReview,
  entries: readonly PlannedSessionEntry[],
): boolean {
  const matched = matchedSessionForReview(review, entries);
  if (matched === null) {
    return true;
  }
  return classifySession(matched) === 'easy';
}

/**
 * The 7-day running km divided by the average weekly km of the prior 28 days, or `null` when
 * the prior 28 days hold no running load (that arm is disabled, DR-97).
 */
export function loadRatio(context: EvaluateContext, nowDate: string): number | null {
  const recentDays = ENGINE_CONFIG.loadRatioWindowDays;
  const chronicDays = ENGINE_CONFIG.chronicWindowDays;
  let recentKm = 0;
  let chronicKm = 0;

  for (const activity of context.activities ?? []) {
    if (!isLive(activity)) {
      continue;
    }
    if (tryLocalDateDayNumber(activity.localDate) === null) {
      continue;
    }
    if (!Number.isFinite(activity.distanceM) || activity.distanceM <= 0) {
      continue;
    }
    const difference = daysBetween(activity.localDate, nowDate);
    const km = activity.distanceM / 1000;
    if (difference >= 0 && difference < recentDays) {
      recentKm += km;
    } else if (difference >= recentDays && difference < recentDays + chronicDays) {
      chronicKm += km;
    }
  }

  const chronicWeeklyKm = chronicKm / (chronicDays / 7);
  if (chronicWeeklyKm <= 0) {
    return null;
  }
  return recentKm / chronicWeeklyKm;
}

function redReasons(
  context: EvaluateContext,
  nowDate: string,
  reviews: readonly ReadinessReview[],
  entries: readonly PlannedSessionEntry[],
): ReadinessReason[] {
  const reasons: ReadinessReason[] = [];
  const lowFeel = ENGINE_CONFIG.review.readiness.lowFeel;

  const recentPain = reviews.filter(
    (review) =>
      review.painLevel === 'pain' &&
      isWithinTrailingDays(review.date, nowDate, ENGINE_CONFIG.painWindowDays),
  );
  if (recentPain.length > 0) {
    const latest = recentPain[recentPain.length - 1];
    reasons.push(
      reason(
        'pain_recent',
        `Pain was recorded on ${latest.date}; readiness stays red until it settles.`,
      ),
    );
  }

  const usableRuns = reviews.filter(
    (review) => review.source === 'run' && review.feltStrength !== null && review.rpe !== null,
  );
  const runTail = usableRuns.slice(-ENGINE_CONFIG.lowFeelRunWindow);
  const hardRuns = runTail.filter((review) => {
    if (review.feltStrength === null || review.rpe === null) {
      return false;
    }
    const expected = expectedRpeForReview(review, entries);
    return (
      review.feltStrength <= lowFeel && review.rpe >= expected + ENGINE_CONFIG.lowFeelRunRpeDelta
    );
  });
  if (hardRuns.length >= ENGINE_CONFIG.lowFeelRunMinCount) {
    reasons.push(
      reason(
        'low_feel_high_rpe',
        `${hardRuns.length} of the last ${runTail.length} runs felt weak with an RPE at least ${ENGINE_CONFIG.lowFeelRunRpeDelta} above the expected effort.`,
      ),
    );
  }

  const soreRed = ENGINE_CONFIG.review.readiness.soreRed;
  const observations = sorenessObservations(context, nowDate);
  const soreTail = observations.slice(-ENGINE_CONFIG.soreRedConsecutive);
  if (
    soreTail.length >= ENGINE_CONFIG.soreRedConsecutive &&
    soreTail.every((observation) => observation.soreness === soreRed)
  ) {
    const latest = soreTail[soreTail.length - 1];
    reasons.push(
      reason(
        'soreness_high',
        `Next-day leg soreness was ${soreRed}/3 on ${ENGINE_CONFIG.soreRedConsecutive} follow-ups in a row, up to ${latest.date}.`,
      ),
    );
  }

  return reasons;
}

function amberReasons(
  context: EvaluateContext,
  nowDate: string,
  reviews: readonly ReadinessReview[],
  entries: readonly PlannedSessionEntry[],
): ReadinessReason[] {
  const reasons: ReadinessReason[] = [];
  const lowFeel = ENGINE_CONFIG.review.readiness.lowFeel;
  const soreAmber = ENGINE_CONFIG.soreAmberMin;

  const recentNiggle = reviews.filter(
    (review) =>
      review.painLevel === 'niggle' &&
      isWithinTrailingDays(review.date, nowDate, ENGINE_CONFIG.niggleWindowDays),
  );
  if (recentNiggle.length > 0) {
    const latest = recentNiggle[recentNiggle.length - 1];
    reasons.push(
      reason(
        'niggle_recent',
        `A niggle was reported on ${latest.date}; keep the next sessions easy.`,
      ),
    );
  }

  const rated = reviews.filter((review) => review.feltStrength !== null);
  const ratedTail = rated.slice(-ENGINE_CONFIG.lowFeelStreak);
  if (ratedTail.some((review) => review.feltStrength !== null && review.feltStrength <= lowFeel)) {
    const latest = ratedTail[ratedTail.length - 1];
    reasons.push(
      reason(
        'low_feel_recent',
        `Felt strength was ${lowFeel} or lower on one of the last ${ratedTail.length} reviews, most recently ${latest.date}.`,
      ),
    );
  }

  const soreFollowUps = sorenessObservations(context, nowDate).filter(
    (observation) => observation.soreness >= soreAmber,
  );
  if (soreFollowUps.length > 0) {
    const latest = soreFollowUps[soreFollowUps.length - 1];
    reasons.push(
      reason(
        'soreness_after_strength',
        `Next-day leg soreness was ${latest.soreness}/3 after strength on ${latest.date}.`,
      ),
    );
  }

  const ratio = loadRatio(context, nowDate);
  const loadLine = ENGINE_CONFIG.review.readiness.loadRatioAmber;
  if (ratio !== null && ratio > loadLine) {
    reasons.push(
      reason(
        'load_ratio_high',
        `The last ${ENGINE_CONFIG.loadRatioWindowDays} days of running are ${ratio.toFixed(2)}x the ${ENGINE_CONFIG.chronicWindowDays}-day weekly average, above the ${loadLine} amber line.`,
      ),
    );
  }

  const emptyTank = reviews.filter(
    (review) =>
      review.source === 'run' &&
      review.tank === 'empty' &&
      isWithinTrailingDays(review.date, nowDate, ENGINE_CONFIG.emptyTankWindowDays) &&
      isEasyRunReview(review, entries),
  );
  if (emptyTank.length > 0) {
    const latest = emptyTank[emptyTank.length - 1];
    reasons.push(
      reason('empty_tank_easy_run', `An easy run on ${latest.date} finished on an empty tank.`),
    );
  }

  return reasons;
}

/**
 * The Review §6.1 readiness status (`green` / `amber` / `red`) with the reasons that triggered
 * it. Red arms win over amber arms; green carries no reasons. Pure, deterministic and
 * non-mutating; a malformed `now` throws `RangeError` naming `now` and its value.
 */
export function computeReadiness(context: EvaluateContext): ReadinessResult {
  const { localDate: nowDate } = parseNow(context);
  const reviews = collectReadinessReviews(context, nowDate);
  const entries = plannedSessionEntries(context);

  const red = redReasons(context, nowDate, reviews, entries);
  if (red.length > 0) {
    return { status: 'red', reasons: red };
  }

  const amber = amberReasons(context, nowDate, reviews, entries);
  if (amber.length > 0) {
    return { status: 'amber', reasons: amber };
  }

  return { status: 'green', reasons: [] };
}
