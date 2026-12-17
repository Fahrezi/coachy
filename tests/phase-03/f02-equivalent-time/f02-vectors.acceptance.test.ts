/**
 * F02 QA acceptance — AC-F02-1 / AC-F02-2: the Appendix C equivalent-time rows.
 *
 * Composition form per DR-38 item 1: every time is asserted as
 * `equivalentTime(vdotFromResult(...), distance_m)` against the Appendix C
 * printed time within ±1 s inclusive. The measured VDOT itself is checked to
 * ±0.05 of the printed label (the F01 contract, re-asserted here so a vector
 * failure can be attributed).
 *
 * Expected values are the Appendix C / card printed values (synthetic data):
 * row 2 at half 2:22:22 → 5K 30:55, 10K 1:04:19, half 2:22:22, marathon 4:51:56;
 * row 5 at marathon 4:00:00 → 5K 25:14, 10K 52:22, half 1:56:06, marathon 4:00:00.
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const TIME_TOLERANCE_S = 1;
const VDOT_TOLERANCE = 0.05;

interface TimeVector {
  readonly distance_m: number;
  readonly expected_s: number;
  readonly label: string;
}

const HALF_RESULT_DISTANCE_M = 21_097.5;
const HALF_RESULT_TIME_S = 8542;

const ROW_2: readonly TimeVector[] = [
  { distance_m: 5000, expected_s: 1855, label: '5K 30:55' },
  { distance_m: 10_000, expected_s: 3859, label: '10K 1:04:19' },
  { distance_m: 21_097.5, expected_s: 8542, label: 'half 2:22:22' },
  { distance_m: 42_195, expected_s: 17_516, label: 'marathon 4:51:56' },
];

const ROW_5: readonly TimeVector[] = [
  { distance_m: 5000, expected_s: 1514, label: '5K 25:14' },
  { distance_m: 10_000, expected_s: 3142, label: '10K 52:22' },
  { distance_m: 21_097.5, expected_s: 6966, label: 'half 1:56:06' },
  { distance_m: 42_195, expected_s: 14_400, label: 'marathon 4:00:00' },
];

function expectTime(actual: number, vector: TimeVector) {
  expect(Number.isInteger(actual), `${vector.label}: not a whole second (${actual})`).toBe(true);
  expect(Number.isFinite(actual), `${vector.label}: got ${actual}`).toBe(true);
  expect(
    Math.abs(actual - vector.expected_s),
    `${vector.label}: got ${actual} s, expected ${vector.expected_s} s ± ${TIME_TOLERANCE_S} s`,
  ).toBeLessThanOrEqual(TIME_TOLERANCE_S);
}

describe('AC-F02-1 — Appendix C row 2 (measured VDOT 29.72 from half 2:22:22)', () => {
  const measured = vdotFromResult(HALF_RESULT_DISTANCE_M, HALF_RESULT_TIME_S);

  it('is composed from the measured VDOT, not the rounded label (DR-38 item 1)', () => {
    expect(Math.abs(measured - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it.each(ROW_2)('predicts $label within ±1 s', (vector) => {
    expectTime(equivalentTime(measured, vector.distance_m), vector);
  });

  it('returns the same half result back out (fixed point, owner exact case)', () => {
    const actual = equivalentTime(measured, HALF_RESULT_DISTANCE_M);

    expect(Number.isInteger(actual)).toBe(true);
    expect(Math.abs(actual - HALF_RESULT_TIME_S)).toBeLessThanOrEqual(TIME_TOLERANCE_S);
  });
});

describe('AC-F02-2 — Appendix C row 5 (measured VDOT 37.90 from marathon 4:00:00)', () => {
  const measured = vdotFromResult(42_195, 14_400);

  it('is composed from the measured VDOT within ±0.05 of the printed label', () => {
    expect(Math.abs(measured - 37.9)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it.each(ROW_5)('predicts $label within ±1 s', (vector) => {
    expectTime(equivalentTime(measured, vector.distance_m), vector);
  });

  it('returns the same marathon result back out (fixed point)', () => {
    const actual = equivalentTime(measured, 42_195);

    expect(Number.isInteger(actual)).toBe(true);
    expect(Math.abs(actual - 14_400)).toBeLessThanOrEqual(TIME_TOLERANCE_S);
  });
});

describe('REQ-F02-1 — interface contract', () => {
  it('has arity 2 and returns a whole number in seconds', () => {
    expect(equivalentTime.length).toBe(2);

    const result = equivalentTime(vdotFromResult(21_097.5, 8542), 5000);
    expect(typeof result).toBe('number');
    expect(Number.isInteger(result)).toBe(true);
  });
});
