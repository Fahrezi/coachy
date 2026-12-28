/**
 * Goal-aware race outlook: current baseline vs goal, rolling estimate, gap and feasibility.
 *
 * Pure and display-only. Composes the existing fitness model (`summarizePlanRequirements`,
 * `selectBaselineVdot`, `feasibility`, `equivalentTime`, `estimateRaceTimes`); no formula is
 * repeated here and nothing mutates a plan.
 */
import { equivalentTime } from './equivalent-time';
import {
  estimateRaceTimes,
  type ActualSummary,
  type InsightRunReview,
  type InsightStrengthReview,
  type RaceTimeEstimate,
} from './insights';
import {
  summarizePlanRequirements,
  type PlanRequirementsGoalLike,
  type PlanRequirementsProfileLike,
  type RequirementWarning,
} from './plan-requirements';
import type { BaselineVdot } from './baseline';
import type { Feasibility, FeasibilityLabel } from './feasibility';

export interface RaceOutlookProfileLike extends PlanRequirementsProfileLike {
  readonly results: PlanRequirementsProfileLike['results'];
}

export interface RaceOutlookGoalLike extends PlanRequirementsGoalLike {
  readonly raceDate: string;
  readonly bGoalTimeS?: number;
}

export interface RaceOutlookInput {
  readonly profile: RaceOutlookProfileLike;
  readonly goal: RaceOutlookGoalLike;
  readonly weeksAvailable: number;
  readonly today: string;
  readonly actualSummaries: ActualSummary;
  readonly runReviews: readonly InsightRunReview[];
  readonly strengthReviews: readonly InsightStrengthReview[];
}

export interface RaceOutlook {
  readonly baseline: BaselineVdot;
  readonly estimate: RaceTimeEstimate;
  readonly goalDistanceM: number;
  readonly goalTimeS: number;
  readonly raceDate: string;
  readonly feasibility: Feasibility;
  /** Predicted time at the goal distance from the rolling estimate (`null` if uncomputable). */
  readonly predictedGoalTimeS: number | null;
  /** `predictedGoalTimeS - goal.time_s`; positive means slower than the goal. */
  readonly gapToGoalS: number | null;
  readonly bGoalTimeS: number | null;
  readonly weeksAvailable: number;
  readonly daysUntilRace: number;
  readonly warnings: readonly RequirementWarning[];
}

const DAY_MS = 86_400_000;

function dayNumber(localDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDate);
  if (match === null) return null;
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== Number(match[1]) ||
    check.getUTCMonth() !== Number(match[2]) - 1 ||
    check.getUTCDate() !== Number(match[3])
  ) {
    return null;
  }
  return Math.floor(ms / DAY_MS);
}

function safeEquivalent(vdot: number, distanceM: number): number | null {
  try {
    return equivalentTime(vdot, distanceM);
  } catch {
    return null;
  }
}

/**
 * Build the goal-aware outlook. Returns `null` when no usable baseline result exists.
 *
 * @throws {RangeError} from the fitness model for invalid goal values, an invalid date or a
 * non-positive `weeksAvailable`.
 */
export function buildRaceOutlook(input: RaceOutlookInput): RaceOutlook | null {
  const requirements = summarizePlanRequirements({
    profile: input.profile,
    goal: input.goal,
    weeksAvailable: input.weeksAvailable,
    today: input.today,
  });

  if (requirements === null) {
    return null;
  }

  const estimate = estimateRaceTimes({
    currentVdot: requirements.baseline.vdot,
    baselineVdot: requirements.baseline.vdot,
    results: input.profile.results,
    actualSummaries: input.actualSummaries,
    runReviews: input.runReviews,
    strengthReviews: input.strengthReviews,
    nowLocalDate: input.today,
  });

  const predictedGoalTimeS = safeEquivalent(estimate.vdotEstimate, input.goal.distance_m);
  const gapToGoalS =
    predictedGoalTimeS === null ? null : predictedGoalTimeS - input.goal.time_s;
  const todayDay = dayNumber(input.today);
  const raceDay = dayNumber(input.goal.raceDate);
  const daysUntilRace =
    todayDay === null || raceDay === null ? 0 : Math.max(0, raceDay - todayDay);

  return {
    baseline: requirements.baseline,
    estimate,
    goalDistanceM: input.goal.distance_m,
    goalTimeS: input.goal.time_s,
    raceDate: input.goal.raceDate,
    feasibility: requirements.feasibility,
    predictedGoalTimeS,
    gapToGoalS,
    bGoalTimeS: input.goal.bGoalTimeS ?? null,
    weeksAvailable: input.weeksAvailable,
    daysUntilRace,
    warnings: requirements.warnings,
  };
}

export type { FeasibilityLabel };
