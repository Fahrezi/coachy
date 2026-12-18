/**
 * Goal feasibility from the current VDOT and a goal race result (F05,
 * `COACH_APP_BUILD_PLAN_V2.md` §3.3).
 *
 * §3.3: "`goalVdot = VDOT(goalDistance, goalTime)`", "`neededGain = goalVdot - currentVdot`",
 * "`weeksAvailable = weeks from the plan start to race date`", "`neededRate = neededGain /
 * weeksAvailable`" (VDOT points per week), the three-row classification table, and the B-goal
 * table ("what is achievable at 0.10, 0.15, 0.20, 0.25, 0.30 VDOT per week"). Every threshold
 * comes from the frozen `FITNESS_CONFIG` object (DR-37); this module repeats no threshold
 * literal and returns numbers plus one label id — no English copy, no formatting.
 *
 * The classification boundaries are read as `neededRate <= realisticMaxRate` realistic,
 * otherwise `<= ambitiousMaxRate` ambitious, otherwise unlikely (DR-38 item 2); a negative or
 * zero rate means the goal is already within reach and is realistic. `neededGain` and
 * `neededRate` are returned unrounded (DR-37), the UI rounds for display.
 *
 * Each B-goal table row is computed from the configured rate, not from the goal: the rate is
 * echoed verbatim, the VDOT after the horizon is `currentVdot + ratePerWeek * weeksAvailable`,
 * and the four predicted times are `equivalentTime` calls at the configured prediction
 * distances (whole seconds, DR-38 item 6). The table is identical for every goal at the same
 * current VDOT and horizon.
 *
 * Units: meters, seconds and VDOT in, integer seconds and unrounded VDOT values out
 * (AGENTS.md, DR-37). Pure: no clock, no randomness, no I/O, no storage, no ambient
 * environment read, no `any`; the arguments are numbers only, so no untrusted text reaches the
 * arithmetic and nothing is rendered, parsed or executed.
 */
import { FITNESS_CONFIG, type FitnessConfig } from './config';
import { equivalentTime } from './equivalent-time';
import { vdotFromResult } from './vdot';

/** The three contracted classification ids (REQ-F05-3); never a sentence. */
export type FeasibilityLabel = 'realistic' | 'ambitious' | 'unlikely';

/** One row of the B-goal table: what one weekly rate buys over the horizon. */
export interface BGoalRow {
  /** The configured rate, verbatim, ascending in the table. */
  ratePerWeek: number;
  /** `currentVdot + ratePerWeek * weeksAvailable`, unrounded. */
  vdotAfterWeeks: number;
  /** Equivalent 5K time in whole seconds. */
  fiveKTime_s: number;
  /** Equivalent 10K time in whole seconds. */
  tenKTime_s: number;
  /** Equivalent half marathon time in whole seconds. */
  halfTime_s: number;
  /** Equivalent marathon time in whole seconds. */
  marathonTime_s: number;
}

/** The feasibility result: goal numbers, one label id and the B-goal table. */
export interface Feasibility {
  /** `vdotFromResult(goalDistance, goalTime)`, unrounded. */
  goalVdot: number;
  /** `goalVdot - currentVdot`; may be zero or negative. */
  neededGain: number;
  /** `neededGain / weeksAvailable`, VDOT points per week, unrounded; may be zero or negative. */
  neededRate: number;
  /** Classification id derived from the configured thresholds. */
  label: FeasibilityLabel;
  /** Exactly `config.bGoalRates.length` rows, in the configured ascending order. */
  bGoalTable: BGoalRow[];
}

/** DR-18 sanity bounds, the same ceilings `vdotFromResult` enforces. */
const MAX_DISTANCE_M = 200_000;
const MAX_TIME_S = 604_800;

/**
 * Classify a goal from the current VDOT and the goal result (§3.3, REQ-F05-2, REQ-F05-3).
 *
 * @param currentVdot current fitness estimate, a finite positive VDOT
 * @param goalDistance goal race distance in meters, `0 < goalDistance <= 200 000`
 * @param goalTime goal race time in seconds, `0 < goalTime <= 604 800`
 * @param weeksAvailable whole weeks from plan start to race date, a positive integer
 * @param config threshold and table configuration; defaults to `FITNESS_CONFIG`
 *
 * @throws {RangeError} naming the argument and the value when `currentVdot`, `goalDistance` or
 * `goalTime` is not finite or is out of range, or when `weeksAvailable` is not a positive
 * integer (so there is never a division by zero). No `NaN` or `Infinity` ever escapes.
 */
export function feasibility(
  currentVdot: number,
  goalDistance: number,
  goalTime: number,
  weeksAvailable: number,
  config: FitnessConfig = FITNESS_CONFIG,
): Feasibility {
  assertCurrentVdot(currentVdot);
  assertGoalDistance(goalDistance);
  assertGoalTime(goalTime);
  assertWeeksAvailable(weeksAvailable);

  const effectiveConfig = resolveConfig(config);
  const goalVdot = vdotFromResult(goalDistance, goalTime);
  const neededGain = goalVdot - currentVdot;
  const neededRate = neededGain / weeksAvailable;

  return {
    goalVdot,
    neededGain,
    neededRate,
    label: classifyRate(neededRate, effectiveConfig),
    bGoalTable: buildBGoalTable(currentVdot, weeksAvailable, effectiveConfig),
  };
}

/** REQ-F05-3 / DR-38 item 2: thresholds come only from the config; zero or negative is within reach. */
function classifyRate(neededRate: number, config: FitnessConfig): FeasibilityLabel {
  if (neededRate <= 0) {
    return 'realistic';
  }
  if (neededRate <= config.realisticMaxRate) {
    return 'realistic';
  }
  if (neededRate <= config.ambitiousMaxRate) {
    return 'ambitious';
  }
  return 'unlikely';
}

/** REQ-F05-4: the table describes what each configured rate buys for this VDOT and horizon. */
function buildBGoalTable(
  currentVdot: number,
  weeksAvailable: number,
  config: FitnessConfig,
): BGoalRow[] {
  const [fiveK, tenK, half, marathon] = config.predictionDistancesM;

  return config.bGoalRates.map((ratePerWeek) => {
    const vdotAfterWeeks = currentVdot + ratePerWeek * weeksAvailable;
    return {
      ratePerWeek,
      vdotAfterWeeks,
      fiveKTime_s: equivalentTime(vdotAfterWeeks, fiveK),
      tenKTime_s: equivalentTime(vdotAfterWeeks, tenK),
      halfTime_s: equivalentTime(vdotAfterWeeks, half),
      marathonTime_s: equivalentTime(vdotAfterWeeks, marathon),
    };
  });
}

/** A null or undefined config falls back to the frozen default (Required Test Coverage). */
function resolveConfig(config: FitnessConfig | null | undefined): FitnessConfig {
  return config ?? FITNESS_CONFIG;
}

function assertCurrentVdot(currentVdot: number): void {
  if (!Number.isFinite(currentVdot)) {
    throw new RangeError(`Expected currentVdot to be a finite number, received ${currentVdot}`);
  }
  if (currentVdot <= 0) {
    throw new RangeError(`Expected currentVdot to be greater than 0, received ${currentVdot}`);
  }
}

function assertGoalDistance(goalDistance: number): void {
  if (!Number.isFinite(goalDistance)) {
    throw new RangeError(
      `Expected goalDistance to be a finite number of meters, received ${goalDistance}`,
    );
  }
  if (goalDistance <= 0) {
    throw new RangeError(
      `Expected goalDistance to be greater than 0 meters, received ${goalDistance}`,
    );
  }
  if (goalDistance > MAX_DISTANCE_M) {
    throw new RangeError(
      `Expected goalDistance to be ${MAX_DISTANCE_M} meters or less, received ${goalDistance}`,
    );
  }
}

function assertGoalTime(goalTime: number): void {
  if (!Number.isFinite(goalTime)) {
    throw new RangeError(
      `Expected goalTime to be a finite number of seconds, received ${goalTime}`,
    );
  }
  if (goalTime <= 0) {
    throw new RangeError(`Expected goalTime to be greater than 0 seconds, received ${goalTime}`);
  }
  if (goalTime > MAX_TIME_S) {
    throw new RangeError(
      `Expected goalTime to be ${MAX_TIME_S} seconds or less, received ${goalTime}`,
    );
  }
}

function assertWeeksAvailable(weeksAvailable: number): void {
  if (
    !Number.isFinite(weeksAvailable) ||
    !Number.isInteger(weeksAvailable) ||
    weeksAvailable <= 0
  ) {
    throw new RangeError(
      `Expected weeksAvailable to be a positive integer number of weeks, received ${weeksAvailable}`,
    );
  }
}
