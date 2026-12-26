/**
 * Plan-update fitness requirements (rework v3, Phase 17).
 *
 * Turns the athlete's current results and a target goal into the fitness view the Plan Update
 * wizard shows: the baseline VDOT and its confidence, the feasibility arithmetic
 * (`goalVdot`, `neededGain`, `neededRate`, label and B-goal table) and the training paces plus
 * predicted equivalent times at the current VDOT. Every number comes from the existing fitness
 * model (`selectBaselineVdot`, `feasibility`, `trainingPaces`, `equivalentTime`); this module
 * only composes them and never re-derives a formula. Pure: no clock, no I/O, no randomness.
 */
import type { BaselineVdot, RunResultLike } from './baseline';
import { selectBaselineVdot } from './baseline';
import { FITNESS_CONFIG, type FitnessConfig } from './config';
import { equivalentTime } from './equivalent-time';
import { feasibility, type BGoalRow, type Feasibility, type FeasibilityLabel } from './feasibility';
import { trainingPaces, type TrainingPaces } from './paces';

/** The structural profile input: a saved `FitnessProfile` satisfies it without a cast. */
export interface PlanRequirementsProfileLike {
  readonly results: readonly RunResultLike[];
}

/** The structural goal input: a saved `Goal` satisfies it without a cast. */
export interface PlanRequirementsGoalLike {
  readonly distance_m: number;
  readonly time_s: number;
}

/** One predicted equivalent time; `null` when the model cannot express that distance. */
export interface RequirementPrediction {
  readonly distance_m: number;
  readonly time_s: number | null;
}

/** The three warning ids that can qualify the feasibility view. */
export type RequirementWarning = 'stale_fitness' | 'goal_borderline' | 'goal_unlikely';

/** Everything the Plan Update "what you need" step reads. */
export interface PlanRequirementsSummary {
  readonly baseline: BaselineVdot;
  readonly feasibility: Feasibility;
  readonly paces: TrainingPaces;
  readonly predictions: readonly RequirementPrediction[];
  readonly goalDistancePrediction: RequirementPrediction | null;
  readonly weeksAvailable: number;
  readonly warnings: readonly RequirementWarning[];
}

export interface SummarizePlanRequirementsInput {
  readonly profile: PlanRequirementsProfileLike;
  readonly goal: PlanRequirementsGoalLike;
  readonly weeksAvailable: number;
  /** Local calendar date `YYYY-MM-DD` of the baseline window. */
  readonly today: string;
  /** Optional fitness thresholds; defaults to the frozen `FITNESS_CONFIG`. */
  readonly config?: FitnessConfig;
}

function safeEquivalent(vdot: number, distance_m: number): number | null {
  try {
    return equivalentTime(vdot, distance_m);
  } catch {
    return null;
  }
}

/**
 * Compose the current-vs-goal fitness requirements.
 *
 * Returns `null` when no usable race result can give a baseline (same rule as onboarding).
 * Throws `RangeError` from the fitness model for an invalid goal, an invalid baseline date or a
 * non-positive `weeksAvailable`; nothing is clamped.
 */
export function summarizePlanRequirements(
  input: SummarizePlanRequirementsInput,
): PlanRequirementsSummary | null {
  const { profile, goal, weeksAvailable, today } = input;
  const config = input.config ?? FITNESS_CONFIG;
  const baseline = selectBaselineVdot(profile.results, today);

  if (baseline === null) {
    return null;
  }

  const feasibilityResult = feasibility(
    baseline.vdot,
    goal.distance_m,
    goal.time_s,
    weeksAvailable,
    config,
  );
  const paces = trainingPaces(baseline.vdot);
  const predictions: RequirementPrediction[] = config.predictionDistancesM.map((distance_m) => ({
    distance_m,
    time_s: safeEquivalent(baseline.vdot, distance_m),
  }));
  const goalIsStandard = config.predictionDistancesM.some(
    (distance) => Math.abs(distance - goal.distance_m) < 0.5,
  );
  const goalDistancePrediction: RequirementPrediction | null = goalIsStandard
    ? null
    : { distance_m: goal.distance_m, time_s: safeEquivalent(baseline.vdot, goal.distance_m) };

  const warnings: RequirementWarning[] = [];

  if (baseline.confidence === 'stale') {
    warnings.push('stale_fitness');
  }
  if (feasibilityResult.label === 'ambitious') {
    warnings.push('goal_borderline');
  }
  if (feasibilityResult.label === 'unlikely') {
    warnings.push('goal_unlikely');
  }

  return {
    baseline,
    feasibility: feasibilityResult,
    paces,
    predictions,
    goalDistancePrediction,
    weeksAvailable,
    warnings,
  };
}

export type { BGoalRow, Feasibility, FeasibilityLabel, TrainingPaces };
