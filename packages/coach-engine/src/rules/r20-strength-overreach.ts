import { ENGINE_CONFIG } from '../config';
import type { Rule } from '../types';
import { emptyResult, finalizeResult, makeDraft, parseNow } from './rule-helpers';
import type { ExerciseLogEntry } from './strength-helpers';
import {
  anyWorkingSetBelowPlanned,
  entriesForExercise,
  exerciseIds,
  exerciseLogEntries,
  isPeakOrTaper,
  STRENGTH_THRESHOLDS,
  strengthTargetFor,
  trailingMatches,
} from './strength-helpers';

/** One session of an exercise showed an overreach signal: no reserve, a missed rep, bad form or "harder". */
function overreachSignal(entry: ExerciseLogEntry): boolean {
  const exercise = entry.exercise;
  return (
    exercise.repsInReserve === 0 ||
    anyWorkingSetBelowPlanned(exercise) ||
    exercise.form === 'breaking_down' ||
    exercise.difficulty === 'harder'
  );
}

function formBreakingDown(entry: ExerciseLogEntry): boolean {
  return entry.exercise.form === 'breaking_down';
}

/**
 * R20 strength_overreach: two consecutive overreach sessions (or one with form breaking down)
 * hold the weight; a third occurrence — and any occurrence in peak or taper — reduces it.
 */
export const R20: Rule = {
  id: 'R20',
  code: 'strength_overreach',
  why: 'Grinding out reps with nothing in reserve or breaking form is where strength work turns into an injury; holding or easing the load keeps the adaptation.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const target = strengthTargetFor(context, nowDate);
    if (target === null) {
      return emptyResult();
    }

    const log = exerciseLogEntries(context, nowDate);
    const adjustments = [];
    for (const exerciseId of exerciseIds(log)) {
      const entries = entriesForExercise(log, exerciseId);
      if (entries.length === 0) {
        continue;
      }
      const trailing = trailingMatches(entries, overreachSignal);
      const latest = entries[entries.length - 1];
      const triggered =
        trailing.length >= STRENGTH_THRESHOLDS.consecutiveSessions || formBreakingDown(latest);
      if (!triggered) {
        continue;
      }

      const reduce =
        isPeakOrTaper(target.phase) ||
        trailing.length >= STRENGTH_THRESHOLDS.overreachThirdOccurrence;
      if (reduce) {
        const reducePct = ENGINE_CONFIG.reduceWeightPctMax;
        adjustments.push(
          makeDraft(
            R20,
            'strength_reduce',
            { exerciseId, reducePct },
            `Repeated overreach on ${exerciseId} (${trailing.length} sessions); cut the weight by ${reducePct}% for the next session.`,
            target.targetWeekNo,
            target.targetSessionId,
          ),
        );
        continue;
      }

      adjustments.push(
        makeDraft(
          R20,
          'strength_hold',
          { exerciseId, keepWeight: true },
          `Overreach on ${exerciseId} without form breaking down; keep the same weight next time.`,
          target.targetWeekNo,
          target.targetSessionId,
        ),
      );
    }

    return adjustments.length === 0 ? emptyResult() : finalizeResult([], adjustments);
  },
};
