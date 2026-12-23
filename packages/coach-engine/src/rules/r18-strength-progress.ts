import { ENGINE_CONFIG } from '../config';
import { computeReadiness } from '../readiness';
import type { Rule } from '../types';
import { emptyResult, finalizeResult, makeDraft, parseNow } from './rule-helpers';
import type { ExerciseLogEntry } from './strength-helpers';
import {
  entriesForExercise,
  exerciseIds,
  exerciseLogEntries,
  increaseStepFor,
  isLowerBodyExercise,
  isPeakOrTaper,
  plateStepFor,
  reachedPlannedReps,
  roundToPlateStep,
  STRENGTH_THRESHOLDS,
  strengthTargetFor,
  topWorkingWeightKg,
  trailingMatches,
} from './strength-helpers';

/**
 * One session of an exercise qualifies when every working set reached its planned reps, the
 * reserve was at least `rirProgressMin`, and form was not breaking down.
 */
function qualifies(entry: ExerciseLogEntry): boolean {
  const rir = entry.exercise.repsInReserve;
  return (
    reachedPlannedReps(entry.exercise) &&
    typeof rir === 'number' &&
    rir >= ENGINE_CONFIG.review.strength.rirProgressMin &&
    entry.exercise.form !== 'breaking_down'
  );
}

/**
 * R18 strength_progress: two consecutive sessions of the same exercise with every working set
 * at its planned reps and at least 2 reps in reserve earns a small weight increase — only with
 * green running readiness and in the base or build phase.
 */
export const R18: Rule = {
  id: 'R18',
  code: 'strength_progress',
  why: 'Two easy sessions in a row mean the bar is ready to move; going up by one plate step keeps the progress steady without a jump.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    if (computeReadiness(context).status !== 'green') {
      return emptyResult();
    }
    const target = strengthTargetFor(context, nowDate);
    if (target === null || isPeakOrTaper(target.phase)) {
      return emptyResult();
    }
    if (target.phase !== 'base' && target.phase !== 'build') {
      return emptyResult();
    }

    const log = exerciseLogEntries(context, nowDate);
    const adjustments = [];
    for (const exerciseId of exerciseIds(log)) {
      const trailing = trailingMatches(entriesForExercise(log, exerciseId), qualifies);
      if (trailing.length < STRENGTH_THRESHOLDS.consecutiveSessions) {
        continue;
      }
      const latest = trailing[trailing.length - 1];
      const isLowerBody = isLowerBodyExercise(exerciseId);
      const plateStepKg = plateStepFor(isLowerBody);
      const increaseKg = increaseStepFor(isLowerBody);
      const currentWeightKg = topWorkingWeightKg(latest.exercise);
      const params: Record<string, string | number | boolean | null> = {
        exerciseId,
        increaseKg,
        plateStepKg,
        isLowerBody,
      };
      if (currentWeightKg !== null) {
        params.currentWeightKg = currentWeightKg;
        params.weightKg = roundToPlateStep(currentWeightKg + increaseKg, plateStepKg);
      }
      const body = isLowerBody ? 'lower-body' : 'upper-body';
      const reason =
        currentWeightKg !== null
          ? `Two ${body} sessions of ${exerciseId} hit every planned rep with reps in reserve; add ${increaseKg} kg to ${roundToPlateStep(currentWeightKg + increaseKg, plateStepKg)} kg.`
          : `Two ${body} sessions of ${exerciseId} hit every planned rep with reps in reserve; add ${increaseKg} kg.`;
      adjustments.push(
        makeDraft(
          R18,
          'strength_increase_weight',
          params,
          reason,
          target.targetWeekNo,
          target.targetSessionId,
        ),
      );
    }

    return adjustments.length === 0 ? emptyResult() : finalizeResult([], adjustments);
  },
};
