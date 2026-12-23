import { REVIEW_CONFIG } from '@coach/shared';

/**
 * The single threshold object of the coach engine (Phase 08 F01; DR-97).
 *
 * Every engine threshold lives here and nowhere else. Review thresholds are not duplicated: the
 * whole shared `REVIEW_CONFIG` is exposed as `review`, and the few derived aliases below read
 * directly from it (plate step, set ceiling, reduce-weight percentage pair). The object is frozen
 * at every level, and the declared types are widened (`number`) so a test can spread a copy and
 * still typecheck, following the `FITNESS_CONFIG` / `PLANNER_LIMITS` precedent.
 *
 * Pure data: no clock, no I/O, no randomness.
 */
export interface EngineConfig {
  /** The shared Review §6.3 configuration, reused (never copied or re-declared). */
  readonly review: typeof REVIEW_CONFIG;
  /** Only sessions with a local date after today and up to today + this many days may change. */
  readonly horizonDays: number;
  /** At most one adjustment in any rolling window of this many days ending at `now`. */
  readonly weeklyLimitDays: number;
  /** Default weekly volume increase cap when the template supplies none, in percent. */
  readonly maxWeeklyIncreasePctDefault: number;
  /** Rounding floor added to the weekly volume cap, in kilometers (DR-58: 0.11). */
  readonly weeklyIncreaseFloorKm: number;
  /** `reduce_volume` allowed percentage range, inclusive. */
  readonly reduceVolumePctMin: number;
  readonly reduceVolumePctMax: number;
  /** `adjust_pace` slower-only seconds-per-kilometer range, inclusive. */
  readonly slowBySecondsPerKmMin: number;
  readonly slowBySecondsPerKmMax: number;
  /** `adjust_pace` default number of future weeks it spans (DR-97). */
  readonly adjustPaceDefaultWeeks: number;
  /** `extend_recovery` default scaling factor when the template supplies none (DR-97: 0.7). */
  readonly recoveryWeekFactorDefault: number;
  /** A pain review within this many local days of `now` is an active pain alert. */
  readonly painAlertWindowDays: number;
  /** One strength progression per exercise in any rolling window of this many days. */
  readonly strengthProgressionDays: number;
  /** Last heavy strength session must be at least this many days before the race. */
  readonly lastHeavySessionDaysBeforeRace: number;
  /** Plate rounding step for upper-body weights, in kilograms (shared review threshold). */
  readonly plateStepKg: number;
  /** Plate rounding step for lower-body weights, in kilograms (shared review threshold). */
  readonly lowerBodyPlateStepKg: number;
  /** Maximum sets an exercise may carry (shared review threshold: 4). */
  readonly maxStrengthSets: number;
  /** `strength_reduce` weight cut bounds, in percent (shared review threshold: 5-10). */
  readonly reduceWeightPctMin: number;
  readonly reduceWeightPctMax: number;
  /** Readiness windows and defaults of Review §6.1 (DR-97 item 7). */
  readonly painWindowDays: number;
  readonly lowFeelRunWindow: number;
  readonly lowFeelRunMinCount: number;
  readonly lowFeelRunRpeDelta: number;
  readonly soreRedConsecutive: number;
  readonly niggleWindowDays: number;
  readonly lowFeelStreak: number;
  readonly soreAmberMin: number;
  readonly loadRatioWindowDays: number;
  readonly chronicWindowDays: number;
  readonly emptyTankWindowDays: number;
  /** Expected RPE by planned session kind (DR-97 item 7). */
  readonly expectedRpe: {
    readonly easy: number;
    readonly long: number;
    readonly quality: number;
    readonly race: number;
    readonly test: number;
    readonly default: number;
  };
  /** Pace allowance formula: never faster than `max(goalPaceSecPerKm, paces.threshold)`. */
  readonly paceAllowanceMode: 'max_goal_and_threshold';
}

export const ENGINE_CONFIG: EngineConfig = Object.freeze<EngineConfig>({
  review: REVIEW_CONFIG,
  horizonDays: 14,
  weeklyLimitDays: 7,
  maxWeeklyIncreasePctDefault: 10,
  weeklyIncreaseFloorKm: 0.11,
  reduceVolumePctMin: 5,
  reduceVolumePctMax: 30,
  slowBySecondsPerKmMin: 5,
  slowBySecondsPerKmMax: 20,
  adjustPaceDefaultWeeks: 2,
  recoveryWeekFactorDefault: 0.7,
  painAlertWindowDays: 7,
  strengthProgressionDays: 7,
  lastHeavySessionDaysBeforeRace: 10,
  plateStepKg: REVIEW_CONFIG.strength.upperStepKg,
  lowerBodyPlateStepKg: REVIEW_CONFIG.strength.lowerStepKg,
  maxStrengthSets: REVIEW_CONFIG.strength.maxSetsDefault,
  reduceWeightPctMin: REVIEW_CONFIG.strength.reduceWeightPct[0],
  reduceWeightPctMax: REVIEW_CONFIG.strength.reduceWeightPct[1],
  painWindowDays: 7,
  lowFeelRunWindow: 3,
  lowFeelRunMinCount: 2,
  lowFeelRunRpeDelta: 2,
  soreRedConsecutive: 2,
  niggleWindowDays: 7,
  lowFeelStreak: 2,
  soreAmberMin: 2,
  loadRatioWindowDays: 7,
  chronicWindowDays: 28,
  emptyTankWindowDays: 7,
  expectedRpe: Object.freeze({
    easy: 5,
    long: 7,
    quality: 8,
    race: 9,
    test: 9,
    default: 6,
  }),
  paceAllowanceMode: 'max_goal_and_threshold',
});
