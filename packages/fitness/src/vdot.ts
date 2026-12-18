/**
 * Daniels-Gilbert VDOT from a race result (F01, `COACH_APP_BUILD_PLAN_V2.md` §3.2).
 *
 * `vdotFromResult` is the arithmetic base of the whole fitness model: `equivalentTime`,
 * `trainingPaces` and `feasibility` all build on it. The formula is implemented exactly as
 * §3.2 prints it — `t` is minutes inside `pct`, `v` is meters per minute, and the classic bug
 * is feeding seconds into `pct`.
 *
 * Units: meters and seconds in (AGENTS.md), an **unrounded** VDOT out — the UI rounds
 * (DR-37). Pure: no clock, no host timezone, no locale, no I/O, no randomness; the arguments
 * are numbers only, so no untrusted text ever reaches the arithmetic.
 */

/** Seconds per minute: §3.2 works in minutes and meters per minute. */
const SECONDS_PER_MINUTE = 60;

/**
 * DR-18 sanity bounds: the distance and time ceilings enforced by the two guards below. They
 * reject nonsense; they do not judge plausibility.
 */
const MAX_DISTANCE_M = 200_000;
const MAX_TIME_S = 604_800;

/** §3.2 coefficients, written exactly as the build plan prints them. */
const VO2_INTERCEPT = -4.6;
const VO2_LINEAR = 0.182258;
const VO2_QUADRATIC = 0.000104;
const PCT_INTERCEPT = 0.8;
const PCT_FAST_TERM = 0.1894393;
const PCT_FAST_DECAY = 0.012778;
const PCT_SLOW_TERM = 0.2989558;
const PCT_SLOW_DECAY = 0.1932605;

/**
 * VDOT of a race result, from §3.2:
 * `vo2 = -4.60 + 0.182258*v + 0.000104*v^2` with `v = distance_m / t` in meters per minute,
 * `pct = 0.8 + 0.1894393*exp(-0.012778*t) + 0.2989558*exp(-0.1932605*t)` with `t` in
 * minutes, and `VDOT = vo2 / pct`.
 *
 * The result is not rounded and not clamped (the formula is applied as written, so walking
 * pace yields the formula's own low value). `exp` of a large negative exponent underflows to
 * `0` for long races; that is correct and still finite.
 *
 * @throws {RangeError} when an argument is not a finite number, is not positive, or is past
 * the DR-18 sanity bounds — always naming the argument and the offending value. No other
 * error type escapes, and the function never returns `NaN` or `Infinity`.
 */
export function vdotFromResult(distance_m: number, time_s: number): number {
  assertDistance(distance_m);
  assertTime(time_s);

  const timeMin = time_s / SECONDS_PER_MINUTE;
  const velocity = distance_m / timeMin; // meters per minute (§3.2)
  const vdot = vo2OfVelocity(velocity) / percentOfMax(timeMin);

  if (!Number.isFinite(vdot)) {
    throw new RangeError(
      `Expected a finite VDOT for distance_m ${distance_m} and time_s ${time_s}, received ${vdot}`,
    );
  }

  return vdot;
}

/** §3.2 `vo2(v)` for `v` in meters per minute. */
function vo2OfVelocity(velocityMPerMin: number): number {
  return VO2_INTERCEPT + VO2_LINEAR * velocityMPerMin + VO2_QUADRATIC * velocityMPerMin ** 2;
}

/** §3.2 `pct(t)` for `t` in minutes. */
function percentOfMax(timeMin: number): number {
  return (
    PCT_INTERCEPT +
    PCT_FAST_TERM * Math.exp(-PCT_FAST_DECAY * timeMin) +
    PCT_SLOW_TERM * Math.exp(-PCT_SLOW_DECAY * timeMin)
  );
}

function assertDistance(distance_m: number): void {
  if (!Number.isFinite(distance_m)) {
    throw new RangeError(
      `Expected distance_m to be a finite number of meters, received ${distance_m}`,
    );
  }
  if (distance_m <= 0) {
    throw new RangeError(`Expected distance_m to be greater than 0 meters, received ${distance_m}`);
  }
  if (distance_m > MAX_DISTANCE_M) {
    throw new RangeError(
      `Expected distance_m to be ${MAX_DISTANCE_M} meters or less, received ${distance_m}`,
    );
  }
}

function assertTime(time_s: number): void {
  if (!Number.isFinite(time_s)) {
    throw new RangeError(`Expected time_s to be a finite number of seconds, received ${time_s}`);
  }
  if (time_s <= 0) {
    throw new RangeError(`Expected time_s to be greater than 0 seconds, received ${time_s}`);
  }
  if (time_s > MAX_TIME_S) {
    throw new RangeError(`Expected time_s to be ${MAX_TIME_S} seconds or less, received ${time_s}`);
  }
}
