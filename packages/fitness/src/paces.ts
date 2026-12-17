/**
 * Training paces from a VDOT (F03, `COACH_APP_BUILD_PLAN_V2.md` §3.2).
 *
 * From one VDOT the six pace targets are: the easy range at 59 % (slow end) and 74 % (fast
 * end) of VDOT, threshold at 88 %, interval at 98 %, repetition at 105 %, and marathon pace as
 * the marathon equivalent time over 42.195 km. Every fraction pace solves `vo2(v) = fraction *
 * VDOT` for the positive root of the §3.2 quadratic and converts that velocity to seconds per
 * kilometre with `1000 / v * 60`; the marathon pace reuses `equivalentTime` (F02) instead of
 * running a second bisection.
 *
 * Units: a VDOT in, six **integer** seconds per kilometre out (AGENTS.md, DR-37 / DR-38 item 8
 * — the UI formats). Pure: no clock, no host timezone, no locale, no I/O, no randomness; the
 * argument is a number only, so no untrusted text reaches the arithmetic and nothing is
 * rendered.
 */
import { FITNESS_CONFIG } from './config';
import { equivalentTime } from './equivalent-time';

/** The six training paces derived from one VDOT, in integer seconds per kilometre. */
export interface TrainingPaces {
  /** 59 % of VDOT: the slow end of the easy range (the larger number of seconds). */
  easySlow: number;
  /** 74 % of VDOT: the fast end of the easy range. */
  easyFast: number;
  /** The marathon equivalent time divided by 42.195 km. */
  marathon: number;
  /** 88 % of VDOT. */
  threshold: number;
  /** 98 % of VDOT. */
  interval: number;
  /** 105 % of VDOT. */
  repetition: number;
}

/** §3.2 `vo2(v)` coefficients, written exactly as the build plan prints them. */
const VO2_INTERCEPT = -4.6;
const VO2_LINEAR = 0.182258;
const VO2_QUADRATIC = 0.000104;

/** §3.2 pace conversion: velocity is meters per minute, pace is seconds per kilometre. */
const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;

/** §3.2 marathon pace: the marathon equivalent time over 42.195 km. */
const MARATHON_DISTANCE_M = 42_195;
const MARATHON_DISTANCE_KM = MARATHON_DISTANCE_M / METERS_PER_KM;

/** REQ-F03-1: every training pace is a whole number of seconds per kilometre, at least 1. */
const MIN_PACE_SEC_PER_KM = 1;

/**
 * The six training paces for `vdot`, in the contracted key order
 * (`easySlow`, `easyFast`, `marathon`, `threshold`, `interval`, `repetition`), each a whole
 * number of seconds per kilometre (`>= 1`).
 *
 * The easy range is not inverted (`easySlow > easyFast`): `easySlow` is the 59 % end (the
 * larger number of seconds) and `easyFast` the 74 % end, matching Appendix C's
 * `fast-slow` print order. Fractions and the marathon distance live in the named constants
 * above or in `FITNESS_CONFIG`; this module repeats no threshold literal.
 *
 * @throws {RangeError} when `vdot` is not a finite number or is not positive, naming the
 * offending value; and when a derived pace would fall outside a positive whole second per
 * kilometre (extreme out-of-range input), naming `vdot` and the computed value. No `NaN`, no
 * `Infinity`, no fractional pace and no silent clamp ever escapes.
 */
export function trainingPaces(vdot: number): TrainingPaces {
  assertVdot(vdot);

  return {
    easySlow: paceAtFraction(vdot, FITNESS_CONFIG.easySlowFraction),
    easyFast: paceAtFraction(vdot, FITNESS_CONFIG.easyFastFraction),
    marathon: marathonPace(vdot),
    threshold: paceAtFraction(vdot, FITNESS_CONFIG.thresholdFraction),
    interval: paceAtFraction(vdot, FITNESS_CONFIG.intervalFraction),
    repetition: paceAtFraction(vdot, FITNESS_CONFIG.repetitionFraction),
  };
}

/** One fraction-based pace: solve §3.2 `vo2(v) = fraction * vdot`, then convert to s/km. */
function paceAtFraction(vdot: number, fraction: number): number {
  const velocityMPerMin = velocityForVo2(fraction * vdot);
  if (!Number.isFinite(velocityMPerMin) || velocityMPerMin <= 0) {
    throw new RangeError(
      `Expected a positive finite velocity for vdot ${vdot}, received ${velocityMPerMin}`,
    );
  }

  const pace = paceFromVelocity(velocityMPerMin);
  assertWholePace(pace, vdot);
  return pace;
}

/**
 * Positive root of `VO2_QUADRATIC * v^2 + VO2_LINEAR * v + (VO2_INTERCEPT - target) = 0`,
 * where `target = fraction * vdot` (§3.2: `vo2(v) = fraction * VDOT`).
 */
function velocityForVo2(targetVo2: number): number {
  const discriminant = VO2_LINEAR ** 2 - 4 * VO2_QUADRATIC * (VO2_INTERCEPT - targetVo2);
  return (-VO2_LINEAR + Math.sqrt(discriminant)) / (2 * VO2_QUADRATIC);
}

/** The single `1000 / v * 60` conversion (REQ-F03-6), rounded half-up to whole s/km. */
function paceFromVelocity(velocityMPerMin: number): number {
  return roundHalfUp((METERS_PER_KM / velocityMPerMin) * SECONDS_PER_MINUTE);
}

/** Marathon pace: the equivalent marathon time over 42.195 km (REQ-F03-4). */
function marathonPace(vdot: number): number {
  const marathonTime_s = equivalentTime(vdot, MARATHON_DISTANCE_M);
  const pace = roundHalfUp(marathonTime_s / MARATHON_DISTANCE_KM);
  assertWholePace(pace, vdot);
  return pace;
}

/** Round half-up to a whole number; every pace argument is positive. */
function roundHalfUp(value: number): number {
  return Math.floor(value + 0.5);
}

/** REQ-F03-1: a pace is a whole number of seconds per kilometre, at least 1. */
function assertWholePace(pace: number, vdot: number): void {
  if (!Number.isInteger(pace) || pace < MIN_PACE_SEC_PER_KM) {
    throw new RangeError(
      `Expected a whole-second pace of at least ${MIN_PACE_SEC_PER_KM} s/km for vdot ${vdot}, ` +
        `received ${pace}`,
    );
  }
}

/** REQ-F03-5: only a finite, positive VDOT names a set of paces. */
function assertVdot(vdot: number): void {
  if (!Number.isFinite(vdot)) {
    throw new RangeError(`Expected vdot to be a finite number, received ${vdot}`);
  }
  if (vdot <= 0) {
    throw new RangeError(`Expected vdot to be greater than 0, received ${vdot}`);
  }
}
