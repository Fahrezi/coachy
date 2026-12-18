/**
 * Equivalent race times by bisection (F02, `COACH_APP_BUILD_PLAN_V2.md` §3.2).
 *
 * §3.2's second bullet: "**Equivalent race times** for any distance: find `t` such that
 * `VDOT(distance, t) = target VDOT` (bisection, 200 iterations)." This is the inverse of
 * `vdotFromResult`, used by the result screen (Phase 9) for the predicted 5K / 10K / half /
 * marathon times and by `feasibility`'s B-goal table (F05, four calls per row).
 *
 * The solve is a plain bisection over the frozen `FITNESS_CONFIG` bracket — no Newton step, no
 * lookup table, no early exit and no data-dependent iteration count — so the output is
 * deterministic on every host. `VDOT(distance, t)` is strictly decreasing in `t` inside the
 * bracket (a longer time is a slower time), which is what makes the bracket check meaningful:
 * a target above the fastest endpoint is unsolvable, and so is a target below the slowest one.
 *
 * Units: a VDOT and meters in, whole seconds out (AGENTS.md, DR-37/DR-38 item 6 — the UI
 * formats). Pure: no clock, no host timezone, no locale, no I/O, no randomness; numbers only,
 * so no untrusted text ever reaches the arithmetic, and nothing is rendered.
 */
import { FITNESS_CONFIG } from './config';
import { vdotFromResult } from './vdot';

/**
 * Finish time in whole seconds that a VDOT predicts for `distance_m` — the inverse of
 * `vdotFromResult(distance_m, t)` (§3.2, bisection with `FITNESS_CONFIG.bisectionIterations`
 * steps, DR-38 item 6).
 *
 * The root is reported as the whole second nearest the final bracket midpoint, rounded
 * half-up; it is always `>= 1` and finite because the bracket is `>= 1 s` by construction.
 * The VDOT formula is never re-implemented here: every evaluation goes through
 * `vdotFromResult`, which also validates `distance_m` (DR-40 (c) N2 — no second, divergent
 * validation path).
 *
 * @throws {RangeError} when `vdot` is not a finite number or is not positive; when
 * `distance_m` is not a finite positive number of meters or exceeds the DR-18 sanity bound
 * (raised by `vdotFromResult`, naming `distance_m`); and when the target lies outside the
 * bracket — faster than the fastest endpoint or slower than the slowest one — naming `vdot`
 * and `distance_m`. There is no clamp and no silent fallback: a bracket failure never returns
 * a plausible-looking time, and the function never returns `NaN` or `Infinity`.
 */
export function equivalentTime(vdot: number, distance_m: number): number {
  assertTargetVdot(vdot);

  const iterations = FITNESS_CONFIG.bisectionIterations;
  const fastestSeconds = FITNESS_CONFIG.equivalentTimeMinSeconds;
  const slowestSeconds = FITNESS_CONFIG.equivalentTimeMaxSeconds;

  // The bracket endpoints also validate `distance_m` (REQ-F02-4/REQ-F02-5).
  const vdotAtFastest = vdotFromResult(distance_m, fastestSeconds);
  if (vdotAtFastest < vdot) {
    throw new RangeError(
      `Expected vdot ${vdot} to be reachable at distance_m ${distance_m} within ` +
        `${fastestSeconds} s to ${slowestSeconds} s, but the fastest bracket endpoint is ` +
        `VDOT ${vdotAtFastest}: the target is faster than the bracket can express`,
    );
  }

  const vdotAtSlowest = vdotFromResult(distance_m, slowestSeconds);
  if (vdotAtSlowest > vdot) {
    throw new RangeError(
      `Expected vdot ${vdot} to be reachable at distance_m ${distance_m} within ` +
        `${fastestSeconds} s to ${slowestSeconds} s, but the slowest bracket endpoint is ` +
        `VDOT ${vdotAtSlowest}: the target is slower than the bracket can express`,
    );
  }

  let lo = fastestSeconds;
  let hi = slowestSeconds;

  // Exactly `bisectionIterations` steps (200): VDOT decreases monotonically in `t` on this
  // bracket, so a midpoint VDOT above the target means the root is later (`lo = mid`).
  for (let step = 0; step < iterations; step += 1) {
    const mid = (lo + hi) / 2;
    if (vdotFromResult(distance_m, mid) > vdot) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return toWholeSeconds((lo + hi) / 2);
}

/** Round half-up to whole seconds; the argument is always positive (`t >= 1 s`). */
function toWholeSeconds(seconds: number): number {
  return Math.floor(seconds + 0.5);
}

/** REQ-F02-5: only a finite, positive VDOT names a solvable target. */
function assertTargetVdot(vdot: number): void {
  if (!Number.isFinite(vdot)) {
    throw new RangeError(`Expected vdot to be a finite number, received ${vdot}`);
  }
  if (vdot <= 0) {
    throw new RangeError(`Expected vdot to be greater than 0, received ${vdot}`);
  }
}
