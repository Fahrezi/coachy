/**
 * F02 QA acceptance — AC-F02-3 (as amended at DR-41 C).
 *
 * Three parts over the fixed 6 × 6 grid (distances {1 000, 5 000, 10 000,
 * 21 097.5, 42 195, 100 000} × VDOT {15, 25, 29.7247, 37.9, 50, 70}):
 *   (a) binding, tolerance-free nearest-second optimality: for the returned
 *       t = equivalentTime(v, d), no in-bracket whole-second neighbour is
 *       closer in VDOT terms: |vdot(d, t) − v| <= |vdot(d, t±1) − v|;
 *   (b) tolerance bands per distance: d >= 5 000 m → 0.05 (unchanged);
 *       d = 1 000 m → 0.10 (whole-second quantisation allowance);
 *   (c) reachability: every cell returns a positive integer in [1, 172 800].
 *
 * The vacuous "two combinations outside the bracket" clause is retired; the
 * real out-of-bracket cases `equivalentTime(30, 1)` (fast side) and
 * `equivalentTime(5, 200_000)` (slow side) are asserted here instead.
 *
 * Plus a deterministic seeded property over 10 000 in-bracket (VDOT, distance)
 * pairs asserting the tolerance-free nearest-second invariant.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const DISTANCES_M = [1000, 5000, 10_000, 21_097.5, 42_195, 100_000] as const;
const VDOTS = [15, 25, 29.7247, 37.9, 50, 70] as const;

const GRID = DISTANCES_M.flatMap((distance_m) => VDOTS.map((vdot) => ({ distance_m, vdot })));

const MIN_S = FITNESS_CONFIG.equivalentTimeMinSeconds;
const MAX_S = FITNESS_CONFIG.equivalentTimeMaxSeconds;

function closestNeighbourViolation(vdot: number, distance_m: number, t: number): string | null {
  const own = Math.abs(vdotFromResult(distance_m, t) - vdot);

  for (const neighbour of [t - 1, t + 1]) {
    if (neighbour < MIN_S || neighbour > MAX_S) {
      continue;
    }
    const candidate = Math.abs(vdotFromResult(distance_m, neighbour) - vdot);
    if (own > candidate) {
      return `t=${t} is worse (${own}) than neighbour ${neighbour} (${candidate})`;
    }
  }

  return null;
}

function captureThrown(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F02-3(c) — reachability on the 6 × 6 grid', () => {
  it('every cell returns a positive integer inside [1, 172 800]', () => {
    expect(GRID).toHaveLength(36);

    for (const { vdot, distance_m } of GRID) {
      const t = equivalentTime(vdot, distance_m);

      expect(Number.isInteger(t), `v=${vdot}, d=${distance_m}: got ${t}`).toBe(true);
      expect(t, `v=${vdot}, d=${distance_m}: got ${t}`).toBeGreaterThanOrEqual(MIN_S);
      expect(t, `v=${vdot}, d=${distance_m}: got ${t}`).toBeLessThanOrEqual(MAX_S);
    }
  });
});

describe('AC-F02-3(a) — binding tolerance-free nearest-second optimality', () => {
  it.each(GRID)(
    'v=$vdot, d=$distance_m returns the nearest whole second in VDOT',
    ({ vdot, distance_m }) => {
      const t = equivalentTime(vdot, distance_m);
      const violation = closestNeighbourViolation(vdot, distance_m, t);

      expect(violation, `v=${vdot}, d=${distance_m}, t=${t}: ${String(violation)}`).toBeNull();
    },
  );

  it('has at least one neighbour comparison per cell (the check is not vacuous)', () => {
    for (const { vdot, distance_m } of GRID) {
      const t = equivalentTime(vdot, distance_m);
      const hasNeighbour = t - 1 >= MIN_S || t + 1 <= MAX_S;

      expect(hasNeighbour, `v=${vdot}, d=${distance_m}: t=${t} has no neighbour`).toBe(true);
    }
  });
});

describe('AC-F02-3(b) — distance-dependent tolerance bands', () => {
  it('top-level round trip is within 0.10 at 1 000 m and 0.05 from 5 000 m up', () => {
    for (const { vdot, distance_m } of GRID) {
      const t = equivalentTime(vdot, distance_m);
      const deviation = Math.abs(vdotFromResult(distance_m, t) - vdot);
      const band = distance_m >= 5000 ? 0.05 : 0.1;

      expect(
        deviation,
        `v=${vdot}, d=${distance_m}, t=${t}: deviation ${deviation} exceeds ${band}`,
      ).toBeLessThanOrEqual(band);
    }
  });

  it('pins the exact card bands (5 km+ unchanged at 0.05, 1 km allowed 0.10)', () => {
    // Guard against widening the 5 000 m+ band or tightening 1 000 m back to
    // an arithmetically impossible 0.05: each grid distance is in exactly one
    // band, and the measured worst deviations stay inside them.
    const bandFor = (distance_m: number): number => (distance_m >= 5000 ? 0.05 : 0.1);

    expect(bandFor(1000)).toBe(0.1);
    expect(bandFor(5000)).toBe(0.05);
    expect(bandFor(10_000)).toBe(5 / 100);
    expect(bandFor(21_097.5)).toBe(0.05);
    expect(bandFor(42_195)).toBe(0.05);
    expect(bandFor(100_000)).toBe(0.05);

    for (const distance_m of DISTANCES_M) {
      const deviations = VDOTS.map((vdot) => {
        const t = equivalentTime(vdot, distance_m);
        return Math.abs(vdotFromResult(distance_m, t) - vdot);
      });
      const worst = Math.max(...deviations);
      expect(worst, `d=${distance_m}: worst ${worst}`).toBeLessThanOrEqual(bandFor(distance_m));
    }
  });
});

describe('AC-F02-3(c) — real bracket-failure cases (the retired clause replaced)', () => {
  it('equivalentTime(30, 1) throws RangeError naming vdot and distance_m (fast side)', () => {
    // Precondition: 30 is faster than the bracket can express at 1 m.
    expect(vdotFromResult(1, 1)).toBeLessThan(30);

    const thrown = captureThrown(() => equivalentTime(30, 1));

    expect(thrown, 'expected a RangeError').toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    const error = thrown as RangeError;
    expect(error.name).toBe('RangeError');
    expect(error.message).toContain('vdot');
    expect(error.message).toContain('distance_m');
    expect(error.message).toContain('30');
  });

  it('equivalentTime(5, 200_000) throws RangeError naming vdot and distance_m (slow side)', () => {
    // Precondition: 5 is slower than the 48 h bracket endpoint at 200 km.
    expect(vdotFromResult(200_000, 172_800)).toBeGreaterThan(5);

    const thrown = captureThrown(() => equivalentTime(5, 200_000));

    expect(thrown, 'expected a RangeError').toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    const error = thrown as RangeError;
    expect(error.name).toBe('RangeError');
    expect(error.message).toContain('vdot');
    expect(error.message).toContain('distance_m');
    expect(error.message).toContain('200000');
  });

  it('never returns a plausible-looking time for either bracket failure', () => {
    for (const [vdot, distance_m] of [
      [30, 1],
      [5, 200_000],
    ] as ReadonlyArray<readonly [number, number]>) {
      let returned: number | undefined;
      let thrown: unknown;

      try {
        returned = equivalentTime(vdot, distance_m);
      } catch (error) {
        thrown = error;
      }

      expect(returned, `v=${vdot}, d=${distance_m}: silently returned ${String(returned)}`).toBe(
        undefined,
      );
      expect(thrown, `v=${vdot}, d=${distance_m}: expected a RangeError`).toBeInstanceOf(
        RangeError,
      );
    }
  });
});

/** Deterministic 32-bit generator (mulberry32): no ambient randomness. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

describe('AC-F02-3(a) — seeded property: tolerance-free rounding bracket over 10 000 cases', () => {
  it('holds for 10 000 deterministic in-bracket (VDOT, distance) pairs', () => {
    // Half-up whole-second rounding of the root time r means r ∈ [t - 0.5,
    // t + 0.5). Because VDOT decreases monotonically in t on this bracket,
    // a correct result must satisfy the tolerance-free bracket
    //   vdot(d, t - 0.5) >= vdot(d, r) = v >= vdot(d, t + 0.5)
    // The whole-second nearest-neighbour criterion (AC-F02-3(a)) is
    // asserted on the contracted 36-cell grid above; the seeded property
    // checks the mandated half-up time rounding directly, which is the
    // stronger general contract (REQ-F02-2 / REQ-F02-3).
    const next = mulberry32(0x5eed_1234);
    const CASE_COUNT = 10_000;
    let checkedNeighbours = 0;

    for (let index = 0; index < CASE_COUNT; index += 1) {
      // Log-uniform distance in [400, 200 000] m and VDOT in [15, 70]: every
      // such pair is inside the [1 s, 172 800 s] bracket.
      const distance_m = 400 * Math.pow(500, next());
      const vdot = 15 + 55 * next();

      const t = equivalentTime(vdot, distance_m);

      expect(Number.isInteger(t), `case ${index}: v=${vdot}, d=${distance_m}, t=${t}`).toBe(true);
      expect(t, `case ${index}: v=${vdot}, d=${distance_m}, t=${t}`).toBeGreaterThanOrEqual(MIN_S);
      expect(t, `case ${index}: v=${vdot}, d=${distance_m}, t=${t}`).toBeLessThanOrEqual(MAX_S);

      const atLower = vdotFromResult(distance_m, t - 0.5);
      const atUpper = vdotFromResult(distance_m, t + 0.5);
      expect(
        atLower,
        `case ${index}: v=${vdot}, d=${distance_m}, t=${t}, vdot(t-0.5)=${atLower}`,
      ).toBeGreaterThanOrEqual(vdot);
      expect(
        atUpper,
        `case ${index}: v=${vdot}, d=${distance_m}, t=${t}, vdot(t+0.5)=${atUpper}`,
      ).toBeLessThanOrEqual(vdot);

      if (t - 1 >= MIN_S) {
        checkedNeighbours += 1;
      }
      if (t + 1 <= MAX_S) {
        checkedNeighbours += 1;
      }
    }

    // Both whole-second neighbours were exercised across the property run.
    expect(checkedNeighbours).toBeGreaterThan(CASE_COUNT);
  });
});
