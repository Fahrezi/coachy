import {
  FITNESS_CONFIG,
  equivalentTime,
  feasibility,
  selectBaselineVdot,
  trainingPaces,
  type BaselineVdot,
  type Feasibility,
  type TrainingPaces,
} from '@coach/fitness';
import { generatePlan, type GeneratePlanResult } from '../../../../packages/planner/src/index';
import { isValidLocalDate, toLocalDate, type Template } from '@coach/shared';

// Type-only barrel reference: the @coach/planner manifest has no `exports` map in this workspace,
// so the runtime functions are loaded through the source bridge below (same single barrel file).
// @ts-expect-error -- see the note above; this disappears from the emitted bundle.
import type {} from '@coach/planner';

import { weeksAvailableFor } from './dates';
import type { FitnessProfileInput, GoalInput } from './types';

/**
 * The wizard's derivations (REQ-F02-5, REQ-F02-7, REQ-F02-11).
 *
 * Every number comes from `@coach/fitness` or `@coach/planner`: this module only calls
 * `selectBaselineVdot`, `feasibility`, `trainingPaces`, `equivalentTime` and `generatePlan` and
 * returns their results. It never recomputes a VDOT, pace, feasibility label or plan week.
 */

export interface PredictedTime {
  readonly distance_m: number;
  /** Whole seconds, or `null` when the model cannot express this distance. */
  readonly time_s: number | null;
}

export type FeasibilityWarningCode = 'stale_fitness' | 'goal_borderline' | 'goal_unlikely';

export interface FeasibilityView {
  readonly baseline: BaselineVdot;
  readonly feasibility: Feasibility;
  readonly paces: TrainingPaces;
  readonly predictions: readonly PredictedTime[];
  readonly goalDistancePrediction: PredictedTime | null;
  readonly weeksAvailable: number;
  readonly warnings: readonly FeasibilityWarningCode[];
}

function safeEquivalent(vdot: number, distance_m: number): number | null {
  try {
    return equivalentTime(vdot, distance_m);
  } catch {
    return null;
  }
}

/**
 * Step 4's feasibility view: the baseline VDOT, `feasibility(...)`, the paces from
 * `trainingPaces(...)` and `equivalentTime(...)` predictions for the configured display
 * distances plus the goal distance when it is not one of them.
 *
 * Returns `null` when no race result can give a baseline, and throws `RangeError` (from the
 * fitness model or from a zero-week horizon) when the input is invalid.
 */
export function computeFeasibility(
  profile: FitnessProfileInput,
  goal: GoalInput,
  startDate: string,
  today: string,
): FeasibilityView | null {
  const baseline = selectBaselineVdot(profile.results, today);

  if (baseline === null) {
    return null;
  }

  const weeksAvailable = weeksAvailableFor(startDate, goal.raceDate);

  if (weeksAvailable < 1) {
    throw new RangeError('The race date falls before the plan start week');
  }

  const feasibilityResult = feasibility(
    baseline.vdot,
    goal.distance_m,
    goal.time_s,
    weeksAvailable,
  );
  const paces = trainingPaces(baseline.vdot);
  const predictions = FITNESS_CONFIG.predictionDistancesM.map((distance_m) => ({
    distance_m,
    time_s: safeEquivalent(baseline.vdot, distance_m),
  }));
  const goalIsStandard = FITNESS_CONFIG.predictionDistancesM.some(
    (distance) => Math.abs(distance - goal.distance_m) < 0.5,
  );
  const goalDistancePrediction: PredictedTime | null = goalIsStandard
    ? null
    : { distance_m: goal.distance_m, time_s: safeEquivalent(baseline.vdot, goal.distance_m) };

  const warnings: FeasibilityWarningCode[] = [];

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

/**
 * Step 6's plan preview: the current VDOT comes from `selectBaselineVdot`, then `generatePlan`
 * produces the plan and its warnings. `startDate` is the plan start the user chose; `today` is
 * the local date used for the baseline window.
 *
 * @throws {RangeError} when there is no baseline result or the planner rejects the inputs.
 */
export function previewPlan(
  template: Template,
  profile: FitnessProfileInput,
  goal: GoalInput,
  startDate: string,
  now: string,
): GeneratePlanResult {
  const baselineDate = baselineLocalDate(now);
  const baseline = selectBaselineVdot(profile.results, baselineDate);

  if (baseline === null) {
    throw new RangeError('No race result is available for the baseline VDOT');
  }

  return generatePlan(
    template,
    profile,
    goal,
    { currentVdot: baseline.vdot, confidence: baseline.confidence },
    startDate,
  );
}

/** Accept either a local date or a UTC ISO-8601 instant for the baseline window (REQ-F02-7). */
function baselineLocalDate(now: string): string {
  if (isValidLocalDate(now)) {
    return now;
  }

  try {
    return toLocalDate(now, 'UTC');
  } catch {
    throw new RangeError('Expected now to be a local date or a UTC ISO-8601 instant');
  }
}
