import { ENGINE_CONFIG } from '../config';
import { computeReadiness } from '../readiness';
import type { Rule } from '../types';
import { emptyResult, finalizeResult, makeDraft, parseNow } from './rule-helpers';
import type { ExerciseLogEntry } from './strength-helpers';
import {
  entriesForExercise,
  exerciseIds,
  exerciseLogEntries,
  isPeakOrTaper,
  STRENGTH_THRESHOLDS,
  strengthTargetFor,
  trailingMatches,
  workingSetCount,
} from './strength-helpers';

/** The single extra set a base-phase session may ask for. */
const ONE_SET = 1;

/**
 * One session of an exercise qualifies when two more sets were possible and at least three reps
 * were left in reserve.
 */
function qualifies(entry: ExerciseLogEntry): boolean {
  const extra = entry.exercise.extraSetsPossible;
  const rir = entry.exercise.repsInReserve;
  return (
    typeof extra === 'number' &&
    extra >= ENGINE_CONFIG.review.strength.extraSetsMin &&
    typeof rir === 'number' &&
    rir >= ENGINE_CONFIG.review.strength.rirAddSetMin
  );
}

/**
 * R19 strength_add_set: two consecutive sessions with spare sets and at least 3 reps in reserve
 * earn one more set — only in the base phase, with green readiness, and below the set ceiling.
 */
export const R19: Rule = {
  id: 'R19',
  code: 'strength_add_set',
  why: 'Spare sets and plenty of reps in reserve mean more volume is cheap; adding one set in the base phase builds the habit before harder phases.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    if (computeReadiness(context).status !== 'green') {
      return emptyResult();
    }
    const target = strengthTargetFor(context, nowDate);
    if (target === null || isPeakOrTaper(target.phase) || target.phase !== 'base') {
      return emptyResult();
    }

    const maxSets = ENGINE_CONFIG.maxStrengthSets;
    const log = exerciseLogEntries(context, nowDate);
    const adjustments = [];
    for (const exerciseId of exerciseIds(log)) {
      const trailing = trailingMatches(entriesForExercise(log, exerciseId), qualifies);
      if (trailing.length < STRENGTH_THRESHOLDS.consecutiveSessions) {
        continue;
      }
      const latest = trailing[trailing.length - 1];
      const currentSets = workingSetCount(latest.exercise);
      if (currentSets < 1 || currentSets >= maxSets) {
        continue;
      }
      adjustments.push(
        makeDraft(
          R19,
          'strength_add_set',
          { exerciseId, currentSets, sets: currentSets + ONE_SET, addSets: ONE_SET },
          `Two sessions of ${exerciseId} left spare sets and reps in reserve; go from ${currentSets} to ${currentSets + ONE_SET} sets.`,
          target.targetWeekNo,
          target.targetSessionId,
        ),
      );
    }

    return adjustments.length === 0 ? emptyResult() : finalizeResult([], adjustments);
  },
};
