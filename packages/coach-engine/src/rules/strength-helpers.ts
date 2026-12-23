/**
 * Pure helpers shared by the strength rules R18-R21 (Phase 08 F03; DR-97 item 8).
 *
 * Everything here is deterministic and side-effect free: lower-body classification, plate
 * rounding, the per-exercise session log in "consecutive session" order, working-set checks and
 * the future strength target the strength drafts point at. Thresholds that already exist in
 * `ENGINE_CONFIG` (plate steps, set ceiling, RIR/extra-set minimums, weight-cut bounds, the
 * 14-day horizon) are read from there; the few numbers the spec leaves outside both shared
 * objects live once in the frozen `STRENGTH_THRESHOLDS` below, never inside a rule.
 *
 * Pure data: no clock, host timezone, randomness or I/O.
 */
import type { PlanWeek, StrengthExerciseReview, StrengthReview, StrengthSet } from '@coach/shared';

import { ENGINE_CONFIG } from '../config';
import {
  compareStrings,
  daysBetween,
  localDateDayNumber,
  plannedSessionEntries,
  tryLocalDateDayNumber,
} from './rule-helpers';
import type { PlannedSessionEntry } from './rule-helpers';
import type { EvaluateContext } from '../types';

/**
 * The DR-97 lower-body exercise pattern (fixture ids chosen to match: squat, deadlift, rdl,
 * lunge, leg, glute, hip, hamstring, quad, calf). `ENGINE_CONFIG` carries no such key today, so
 * — like F02's `RULE_THRESHOLDS` — the single editable copy lives here (see the F03 dev report
 * "Known gap").
 */
export const LOWER_BODY_EXERCISE_PATTERN =
  /(squat|deadlift|rdl|lunge|leg|glute|hip|hamstring|quad|calf)/;

/** Numbers Review §6.2 leaves outside `REVIEW_CONFIG` / `ENGINE_CONFIG` (single edit point). */
export const STRENGTH_THRESHOLDS = Object.freeze({
  /** R18/R19/R20: the qualification must hold on this many consecutive sessions of the exercise. */
  consecutiveSessions: 2,
  /** R20: the occurrence on which the proposal becomes `strength_reduce`. */
  overreachThirdOccurrence: 3,
  /** R21: occurrences after which `strength_move_earlier` is proposed. */
  conflictOccurrencesForMove: 2,
});

/** One reviewed exercise of one strength review, in the deterministic "consecutive" order. */
export interface ExerciseLogEntry {
  readonly exerciseId: string;
  readonly date: string;
  readonly day: number;
  readonly reviewId: string;
  readonly review: StrengthReview;
  readonly exercise: StrengthExerciseReview;
}

/** The future strength target a strength draft points at, with the phase that gates it. */
export interface StrengthTarget {
  readonly targetSessionId: string | null;
  readonly targetWeekNo: number | null;
  readonly phase: PlanWeek['phase'];
}

/** Whether an exercise id (and optional display name) is a lower-body lift. */
export function isLowerBodyExercise(exerciseId: string, name?: string | null): boolean {
  if (LOWER_BODY_EXERCISE_PATTERN.test(exerciseId.toLowerCase())) {
    return true;
  }
  return typeof name === 'string' && LOWER_BODY_EXERCISE_PATTERN.test(name.toLowerCase());
}

/** Whether a strength review logged at least one non-skipped lower-body exercise. */
export function isLowerBodyStrengthReview(review: StrengthReview): boolean {
  return (review.exercises ?? []).some(
    (exercise) => exercise.skipped !== true && isLowerBodyExercise(exercise.exerciseId),
  );
}

/** The plate step in kilograms for an upper- or lower-body lift (shared review thresholds). */
export function plateStepFor(isLowerBody: boolean): number {
  return isLowerBody ? ENGINE_CONFIG.lowerBodyPlateStepKg : ENGINE_CONFIG.plateStepKg;
}

/** The smallest weight increase in kilograms: +2.5 kg upper body, +5 kg lower body. */
export function increaseStepFor(isLowerBody: boolean): number {
  return plateStepFor(isLowerBody);
}

/** Round a weight to the nearest multiple of `stepKg` (no rounding for a non-positive step). */
export function roundToPlateStep(weightKg: number, stepKg: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(stepKg) || stepKg <= 0) {
    return weightKg;
  }
  return Math.round(weightKg / stepKg) * stepKg;
}

/**
 * Live, non-future reviewed exercises of `context.strength.reviews`, ordered by session date,
 * then review id, then exercise id (DR-97: the deterministic "consecutive" ordering key).
 * A skipped exercise is not a session of that exercise and a repeat of the same exercise id
 * inside one review keeps its first entry, so one review contributes at most one entry per
 * exercise.
 */
export function exerciseLogEntries(context: EvaluateContext, nowDate: string): ExerciseLogEntry[] {
  const nowDay = localDateDayNumber(nowDate, 'now');
  const items: ExerciseLogEntry[] = [];
  const seen = new Set<string>();

  for (const review of context.strength?.reviews ?? []) {
    if (review.deletedAt !== null && review.deletedAt !== undefined) {
      continue;
    }
    const day = tryLocalDateDayNumber(review.date);
    if (day === null || day > nowDay) {
      continue;
    }
    for (const exercise of review.exercises ?? []) {
      if (exercise.skipped === true) {
        continue;
      }
      const key = `${review.id}#${exercise.exerciseId}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      items.push({
        exerciseId: exercise.exerciseId,
        date: review.date,
        day,
        reviewId: review.id,
        review,
        exercise,
      });
    }
  }

  items.sort(
    (left, right) =>
      left.day - right.day ||
      compareStrings(left.reviewId, right.reviewId) ||
      compareStrings(left.exerciseId, right.exerciseId),
  );
  return items;
}

/** The entries of one exercise, in ascending session order. */
export function entriesForExercise(
  entries: readonly ExerciseLogEntry[],
  exerciseId: string,
): ExerciseLogEntry[] {
  return entries.filter((entry) => entry.exerciseId === exerciseId);
}

/** The exercise ids of the log, in first-seen (date, id) order and deduplicated. */
export function exerciseIds(entries: readonly ExerciseLogEntry[]): string[] {
  const ids: string[] = [];
  for (const entry of entries) {
    if (!ids.includes(entry.exerciseId)) {
      ids.push(entry.exerciseId);
    }
  }
  return ids;
}

/** The maximal trailing run of items that satisfy `predicate` (empty when the last one fails). */
export function trailingMatches<T>(items: readonly T[], predicate: (item: T) => boolean): T[] {
  let start = items.length;
  while (start > 0 && predicate(items[start - 1])) {
    start -= 1;
  }
  return items.slice(start);
}

/** The completed sets of a reviewed exercise (the working sets). */
export function workingSets(exercise: StrengthExerciseReview): StrengthSet[] {
  return (exercise.sets ?? []).filter((set) => set.done);
}

/** Whether every working set has a planned rep target and reached it (at least one set). */
export function reachedPlannedReps(exercise: StrengthExerciseReview): boolean {
  const sets = workingSets(exercise);
  if (sets.length === 0) {
    return false;
  }
  return sets.every((set) => set.plannedReps !== null && set.reps >= set.plannedReps);
}

/** Whether any working set with a planned rep target fell short of it. */
export function anyWorkingSetBelowPlanned(exercise: StrengthExerciseReview): boolean {
  return workingSets(exercise).some(
    (set) => set.plannedReps !== null && set.reps < set.plannedReps,
  );
}

/** The number of logged sets of a reviewed exercise (the set count a progression would raise). */
export function workingSetCount(exercise: StrengthExerciseReview): number {
  return (exercise.sets ?? []).length;
}

/** The heaviest logged working weight in kilograms, or `null` when nothing positive was logged. */
export function topWorkingWeightKg(exercise: StrengthExerciseReview): number | null {
  let top: number | null = null;
  for (const set of workingSets(exercise)) {
    if (!Number.isFinite(set.weightKg) || set.weightKg <= 0) {
      continue;
    }
    if (top === null || set.weightKg > top) {
      top = set.weightKg;
    }
  }
  return top;
}

/** The earliest future planned strength session within the DR-97 horizon, if any. */
export function nextStrengthSession(
  context: EvaluateContext,
  nowDate: string,
): PlannedSessionEntry | null {
  const candidates = plannedSessionEntries(context)
    .filter(({ session }) => {
      if (session.slot !== 'strength') {
        return false;
      }
      const difference = daysBetween(nowDate, session.date);
      return difference > 0 && difference <= ENGINE_CONFIG.horizonDays;
    })
    .sort(
      (left, right) =>
        localDateDayNumber(left.session.date, 'session.date') -
          localDateDayNumber(right.session.date, 'session.date') ||
        compareStrings(left.session.id, right.session.id),
    );
  return candidates.length === 0 ? null : candidates[0];
}

/**
 * The plan phase and target a strength draft points at:
 *
 * 1. the earliest future planned strength session inside the adjustment horizon;
 * 2. otherwise the week of the earliest future strength session (no session id yet);
 * 3. otherwise the next week starting after today, then the week containing today, then the
 *    last planned week — always with its phase, so a peak/taper gate cannot be skipped.
 *
 * `null` when the plan carries no usable week (fail closed: the rule emits nothing).
 */
export function strengthTargetFor(
  context: EvaluateContext,
  nowDate: string,
): StrengthTarget | null {
  const nowDay = localDateDayNumber(nowDate, 'now');
  const entries = plannedSessionEntries(context);
  const futureStrength = entries
    .filter(({ session }) => session.slot === 'strength' && daysBetween(nowDate, session.date) > 0)
    .sort(
      (left, right) =>
        localDateDayNumber(left.session.date, 'session.date') -
          localDateDayNumber(right.session.date, 'session.date') ||
        compareStrings(left.session.id, right.session.id),
    );

  const inHorizon = futureStrength.find(
    ({ session }) => daysBetween(nowDate, session.date) <= ENGINE_CONFIG.horizonDays,
  );
  if (inHorizon !== undefined) {
    return {
      targetSessionId: inHorizon.session.id,
      targetWeekNo: inHorizon.week.weekNo,
      phase: inHorizon.week.phase,
    };
  }
  if (futureStrength.length > 0) {
    const week = futureStrength[0].week;
    return { targetSessionId: null, targetWeekNo: week.weekNo, phase: week.phase };
  }

  const weeks = [...(context.plan?.weeks ?? [])]
    .filter((week) => tryLocalDateDayNumber(week.startDate) !== null)
    .sort((left, right) => left.weekNo - right.weekNo);
  if (weeks.length === 0) {
    return null;
  }

  const nextWeek = weeks.find((week) => daysBetween(nowDate, week.startDate) > 0);
  if (nextWeek !== undefined) {
    return { targetSessionId: null, targetWeekNo: nextWeek.weekNo, phase: nextWeek.phase };
  }

  const currentWeek = weeks.find((week) => {
    const start = tryLocalDateDayNumber(week.startDate);
    return start !== null && start <= nowDay && nowDay <= start + 6;
  });
  if (currentWeek !== undefined) {
    return { targetSessionId: null, targetWeekNo: currentWeek.weekNo, phase: currentWeek.phase };
  }

  const last = weeks[weeks.length - 1];
  return { targetSessionId: null, targetWeekNo: last.weekNo, phase: last.phase };
}

/** Whether a plan week phase forbids strength weight/set increases (Review §6.2 guardrail). */
export function isPeakOrTaper(phase: PlanWeek['phase']): boolean {
  return phase === 'peak' || phase === 'taper';
}
