/**
 * The single limits and vocabulary object of the planner (F01).
 *
 * Every Phase 4 constant lives here and nowhere else (DR-50 A4, REQ-F01-4):
 * the §4.1 file/string/expression limits, the eight pace tokens in the §4.1
 * order, the three named expression functions, the four profile expression
 * variables, the `distanceKm` tokens, the four §4.2 warning codes and the four
 * plan phase names. Later modules read this object and never repeat a literal.
 *
 * The object is frozen at every level, and the declared types are deliberately
 * widened (`number`, `readonly string[]`) so a caller — and the tests — can
 * pass a spread copy and still typecheck (the DR-37 `FITNESS_CONFIG` precedent).
 *
 * Pure data: no clock, no I/O, no randomness.
 */
export interface PlannerLimits {
  /** §4.1 template size limit, UTF-8 bytes (`256 * 1024`). */
  readonly maxTemplateBytes: number;
  /** §4.1 limit on any single string anywhere in the document, characters. */
  readonly maxStringLength: number;
  /** DR-50 A3 expression parser nesting limit. */
  readonly maxExpressionDepth: number;
  /** DR-50 A3 pace-offset bound: `+Ns` / `-Ns` with `1 <= N <= 600`. */
  readonly maxPaceOffsetSeconds: number;
  /** §4.1 pace tokens in the §4.1 order. */
  readonly paceTokens: readonly string[];
  /** §4.1 named expression functions (hand-written parser, never `eval`). */
  readonly expressionFunctions: readonly string[];
  /** §4.1 profile variables an expression may read. */
  readonly expressionVariables: readonly string[];
  /** §4.1 `distanceKm` tokens: exact names that drive the progression rules. */
  readonly distanceTokens: readonly string[];
  /** §4.2 warning codes returned by `generatePlan`. */
  readonly warningCodes: readonly string[];
  /** Review §6.2 / §4.2 plan phase names. */
  readonly planPhases: readonly string[];
}

export const PLANNER_LIMITS: PlannerLimits = Object.freeze<PlannerLimits>({
  maxTemplateBytes: 262_144,
  maxStringLength: 500,
  maxExpressionDepth: 8,
  maxPaceOffsetSeconds: 600,
  paceTokens: Object.freeze([
    'easy_slow',
    'easy_fast',
    'threshold',
    'interval',
    'rep',
    'marathon',
    'goal',
    'current_race',
  ]),
  expressionFunctions: Object.freeze(['max', 'min', 'round']),
  expressionVariables: Object.freeze([
    'longestRecentRunKm',
    'avgWeeklyKm4w',
    'runsPerWeek',
    'experienceMonths',
  ]),
  distanceTokens: Object.freeze(['fill', 'progress', 'progress-']),
  warningCodes: Object.freeze([
    'compressed_plan',
    'stale_fitness',
    'long_run_share_above_limit',
    'volume_ramp_unreachable',
  ]),
  planPhases: Object.freeze(['base', 'build', 'peak', 'taper']),
});
