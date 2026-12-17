/**
 * F02 QA acceptance — REQ-F02-2 / REQ-F02-3 bisection contract, independently
 * re-implemented from the card's specification (behavior-only seam:
 * `vdotFromResult(distance_m, t)` from `./vdot`; the formula is not re-done).
 *
 * Reference algorithm (REQ-F02-2):
 *   bracket = [FITNESS_CONFIG.equivalentTimeMinSeconds,
 *              FITNESS_CONFIG.equivalentTimeMaxSeconds] = [1, 172 800] s
 *   exactly FITNESS_CONFIG.bisectionIterations = 200 steps:
 *     mid = (lo + hi) / 2
 *     vdotAt(mid) > target ? lo = mid : hi = mid
 *   return round-half-up((lo + hi) / 2) = Math.floor((lo + hi) / 2 + 0.5)
 *
 * No Newton step, no table, no early exit, no data-dependent loop count.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const DISTANCES_M = [1000, 5000, 10_000, 21_097.5, 42_195, 100_000] as const;
const VDOTS = [15, 25, 29.7247, 37.9, 50, 70] as const;

function referenceEquivalentTime(vdot: number, distance_m: number): number {
  let lo = FITNESS_CONFIG.equivalentTimeMinSeconds;
  let hi = FITNESS_CONFIG.equivalentTimeMaxSeconds;

  for (let step = 0; step < FITNESS_CONFIG.bisectionIterations; step += 1) {
    const mid = (lo + hi) / 2;
    if (vdotFromResult(distance_m, mid) > vdot) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return Math.floor((lo + hi) / 2 + 0.5);
}

describe('REQ-F02-2 — the bisection bracket and step count are the contracted config values', () => {
  it('uses exactly 200 iterations over [1, 172 800] seconds', () => {
    expect(FITNESS_CONFIG.bisectionIterations).toBe(200);
    expect(FITNESS_CONFIG.equivalentTimeMinSeconds).toBe(1);
    expect(FITNESS_CONFIG.equivalentTimeMaxSeconds).toBe(172_800);
  });

  it('has a non-vacuous reference: 20 steps can differ from 200 steps', () => {
    // A contract probe: if the implementation skipped most of the bisection
    // (e.g. stopped at 20 steps), at least one grid cell would differ because
    // the bracket would still be ~0.16 s wide. The probe is informational —
    // the reference comparison below is the binding assertion.
    const coarse = (vdot: number, distance_m: number): number => {
      let lo = FITNESS_CONFIG.equivalentTimeMinSeconds;
      let hi = FITNESS_CONFIG.equivalentTimeMaxSeconds;
      for (let step = 0; step < 20; step += 1) {
        const mid = (lo + hi) / 2;
        if (vdotFromResult(distance_m, mid) > vdot) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return Math.floor((lo + hi) / 2 + 0.5);
    };

    const differences = DISTANCES_M.flatMap((distance_m) =>
      VDOTS.map((vdot) => coarse(vdot, distance_m) - equivalentTime(vdot, distance_m)),
    ).filter((delta) => delta !== 0);

    expect(differences.length, 'a 20-step bisection should not match the contract').toBeGreaterThan(
      0,
    );
  });
});

describe('REQ-F02-2 / REQ-F02-3 — equivalentTime matches the 200-step half-up reference exactly', () => {
  it.each(DISTANCES_M.flatMap((distance_m) => VDOTS.map((vdot) => ({ vdot, distance_m }))))(
    'v=$vdot, d=$distance_m',
    ({ vdot, distance_m }) => {
      const actual = equivalentTime(vdot, distance_m);
      const expected = referenceEquivalentTime(vdot, distance_m);

      expect(actual, `v=${vdot}, d=${distance_m}`).toBe(expected);
    },
  );

  it('matches the reference on boundary and Appendix-C composition cases', () => {
    const cases: ReadonlyArray<readonly [number, number]> = [
      [vdotFromResult(21_097.5, 8542), 5000],
      [vdotFromResult(21_097.5, 8542), 10_000],
      [vdotFromResult(21_097.5, 8542), 21_097.5],
      [vdotFromResult(21_097.5, 8542), 42_195],
      [vdotFromResult(42_195, 14_400), 5000],
      [vdotFromResult(42_195, 14_400), 10_000],
      [vdotFromResult(42_195, 14_400), 21_097.5],
      [vdotFromResult(42_195, 14_400), 42_195],
      [vdotFromResult(400, 60), 400],
      [vdotFromResult(21_097.5, 7200), 21_097.5],
      [vdotFromResult(42_195, 21_600), 42_195],
      [30, 200_000],
      [vdotFromResult(200_000, 172_800), 200_000],
      [vdotFromResult(5000, 1), 5000],
    ];

    for (const [vdot, distance_m] of cases) {
      expect(
        equivalentTime(vdot, distance_m),
        `v=${vdot}, d=${distance_m} differs from the 200-step half-up reference`,
      ).toBe(referenceEquivalentTime(vdot, distance_m));
    }
  });

  it('returns a whole number >= 1 for every reference case', () => {
    for (const distance_m of DISTANCES_M) {
      for (const vdot of VDOTS) {
        const actual = equivalentTime(vdot, distance_m);
        expect(Number.isInteger(actual)).toBe(true);
        expect(actual).toBeGreaterThanOrEqual(FITNESS_CONFIG.equivalentTimeMinSeconds);
      }
    }
  });

  it('matches the reference on 10 000 seeded in-bracket (VDOT, distance) pairs', () => {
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

    const next = mulberry32(0x5eed_1234);
    const CASE_COUNT = 10_000;

    for (let index = 0; index < CASE_COUNT; index += 1) {
      const distance_m = 400 * Math.pow(500, next());
      const vdot = 15 + 55 * next();

      expect(
        equivalentTime(vdot, distance_m),
        `case ${index}: v=${vdot}, d=${distance_m} differs from the 200-step half-up reference`,
      ).toBe(referenceEquivalentTime(vdot, distance_m));
    }
  });
});
