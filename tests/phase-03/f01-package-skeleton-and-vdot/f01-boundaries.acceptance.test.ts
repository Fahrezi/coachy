/**
 * F01 QA acceptance — boundaries of `vdotFromResult` (§"Required Test
 * Coverage": smallest accepted distance, 400 m / 200 km, `time_s = 1`, the
 * exact DR-18 ceilings, a 2-hour half, a 6-hour marathon).
 *
 * Expected values recomputed from §3.2 in a throwaway script (no import of the
 * implementation). Tolerance: 0.05 absolute for normal magnitudes, 1e-9
 * relative where the raw formula is astronomically large.
 */
import { describe, expect, it } from 'vitest';

import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const VDOT_TOLERANCE = 0.05;

function expectAbsolute(actual: number, expected: number, label: string) {
  expect(Number.isFinite(actual), `${label}: got ${actual}`).toBe(true);
  expect(
    Math.abs(actual - expected),
    `${label}: got ${actual}, expected ${expected}`,
  ).toBeLessThanOrEqual(VDOT_TOLERANCE);
}

function expectRelative(actual: number, expected: number, label: string) {
  expect(Number.isFinite(actual), `${label}: got ${actual}`).toBe(true);
  const relative = Math.abs(actual - expected) / Math.abs(expected);
  expect(relative, `${label}: got ${actual}, expected ${expected}`).toBeLessThanOrEqual(1e-9);
}

describe('AC-F01-6 / boundaries — the accepted edges stay accepted and finite', () => {
  it('accepts the smallest distance (1 m in 1 s)', () => {
    expectAbsolute(vdotFromResult(1, 1), 5.2119889352, '1 m / 1 s');
  });

  it('accepts a 400 m / 60 s pair', () => {
    expectAbsolute(vdotFromResult(400, 60), 68.8661543945, '400 m / 60 s');
  });

  it('accepts time_s = 1', () => {
    expectRelative(vdotFromResult(5000, 1), 7_312_972.8790568039, '5 km / 1 s');
  });

  it('accepts the exact DR-18 ceilings (200000 m, 604800 s) without a clamp', () => {
    const value = vdotFromResult(200_000, 604_800);

    expectAbsolute(value, -1.178534423, 'ceilings 200 km / 7 days');
    // No silent clamp to 0: the formula's own (negative) value is returned.
    expect(value).toBeLessThan(0);
  });

  it('accepts the ceiling distance with the minimum time and stays finite', () => {
    expectRelative(vdotFromResult(200_000, 1), 11_634_506_934.4148521423, '200 km / 1 s');
  });

  it('accepts the ceiling time with the minimum distance and stays finite', () => {
    expectAbsolute(vdotFromResult(1, 604_800), -5.7499773986, '1 m / 604800 s');
  });

  it('handles a 2-hour half marathon', () => {
    expectAbsolute(vdotFromResult(21_097.5, 7200), 36.4591586879, 'half / 2:00:00');
  });

  it('handles a 6-hour marathon (exp underflow path) with no NaN', () => {
    const value = vdotFromResult(42_195, 21_600);

    expectAbsolute(value, 22.6846175608, 'marathon / 6:00:00');
    expect(Number.isNaN(value)).toBe(false);
    expect(Number.isFinite(value)).toBe(true);
  });

  it('never returns NaN or Infinity across the accepted boundary grid', () => {
    const distances = [1, 400, 5000, 10_000, 21_097.5, 42_195, 200_000];
    const times = [1, 60, 600, 3600, 8542, 14_400, 86_400, 604_800];

    for (const distance_m of distances) {
      for (const time_s of times) {
        const value = vdotFromResult(distance_m, time_s);
        expect(Number.isNaN(value), `${distance_m} m / ${time_s} s returned NaN`).toBe(false);
        expect(Number.isFinite(value), `${distance_m} m / ${time_s} s returned ${value}`).toBe(
          true,
        );
      }
    }
  });
});
