/**
 * The single threshold object of the fitness model (F01).
 *
 * Every threshold of Phase 3 lives here and nowhere else (DR-37): §3.2's 8-week baseline
 * window, the §3.3 classification rates and B-goal table, the §3.2 training-pace fractions,
 * the 0.7/0.3 smoothing weights, the bisection settings and the four display distances.
 * Later modules read this object and never repeat a literal.
 *
 * The object is frozen at every level, and the declared types are deliberately widened
 * (`number`, `readonly number[]`) so a caller — `feasibility`, and the QA suites — can pass
 * `{ ...FITNESS_CONFIG, ambitiousMaxRate: 0.2 }` and still typecheck (DR-37).
 *
 * Pure data: no clock, no I/O, no randomness.
 */
export interface FitnessConfig {
  /** §3.2 baseline window: only results from the last this-many weeks are measured candidates. */
  readonly baselineWindowWeeks: number;
  /** §3.3 classification thresholds, VDOT points per week (`<= realistic` realistic). */
  readonly realisticMaxRate: number;
  /** §3.3 classification thresholds, VDOT points per week (`<= ambitious` ambitious). */
  readonly ambitiousMaxRate: number;
  /** §3.3 B-goal table rates, ascending, VDOT points per week. */
  readonly bGoalRates: readonly number[];
  /** §3.2 training-pace fractions of VDOT: the fast end of the easy range (74 %). */
  readonly easyFastFraction: number;
  /** §3.2 training-pace fractions of VDOT: the slow end of the easy range (59 %). */
  readonly easySlowFraction: number;
  /** §3.2 training-pace fractions of VDOT: threshold (88 %). */
  readonly thresholdFraction: number;
  /** §3.2 training-pace fractions of VDOT: interval (98 %). */
  readonly intervalFraction: number;
  /** §3.2 training-pace fractions of VDOT: repetition (105 %). */
  readonly repetitionFraction: number;
  /** §3.2 smoothing: `new = oldWeight * old + measuredWeight * measured`. */
  readonly smoothingOldWeight: number;
  /** §3.2 smoothing: `new = oldWeight * old + measuredWeight * measured`. */
  readonly smoothingMeasuredWeight: number;
  /** §3.2 equivalent-time solve: bisection, this many iterations, no early exit. */
  readonly bisectionIterations: number;
  /** §3.2 equivalent-time bisection bracket, lower bound in seconds. */
  readonly equivalentTimeMinSeconds: number;
  /** §3.2 equivalent-time bisection bracket, upper bound in seconds (48 h). */
  readonly equivalentTimeMaxSeconds: number;
  /** §3.3/§3.3b display distances in meters: 5K, 10K, half, marathon, ascending. */
  readonly predictionDistancesM: readonly number[];
}

export const FITNESS_CONFIG: FitnessConfig = Object.freeze<FitnessConfig>({
  baselineWindowWeeks: 8,
  realisticMaxRate: 0.15,
  ambitiousMaxRate: 0.3,
  bGoalRates: Object.freeze([0.1, 0.15, 0.2, 0.25, 0.3]),
  easyFastFraction: 0.74,
  easySlowFraction: 0.59,
  thresholdFraction: 0.88,
  intervalFraction: 0.98,
  repetitionFraction: 1.05,
  smoothingOldWeight: 0.7,
  smoothingMeasuredWeight: 0.3,
  bisectionIterations: 200,
  equivalentTimeMinSeconds: 1,
  equivalentTimeMaxSeconds: 172_800,
  predictionDistancesM: Object.freeze([5000, 10_000, 21_097.5, 42_195]),
});
