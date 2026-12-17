/**
 * F01 QA acceptance — Appendix C VDOT vectors and §3.2 formula fidelity.
 *
 * Written from the feature card + Appendix C, never from the implementation.
 * Every expected number below was recomputed independently from the formulas
 * the card prints (§3.2), in a separate throwaway script:
 *
 *   t    = time_s / 60                                          (minutes)
 *   v    = distance_m / t                                       (m per minute)
 *   vo2  = -4.60 + 0.182258*v + 0.000104*v^2
 *   pct  = 0.8 + 0.1894393*exp(-0.012778*t) + 0.2989558*exp(-0.1932605*t)
 *   VDOT = vo2 / pct                                            (unrounded)
 *
 * Tolerance: VDOT 0.05 (Appendix C). Nothing is loosened.
 *
 * Covers AC-F01-1, AC-F01-2, AC-F01-3 and the REQ-F01-3 "not rounded" rule.
 */
import { describe, expect, it } from 'vitest';

import { vdotFromResult } from '../../../packages/fitness/src/vdot';

/** Appendix C tolerance for VDOT rows. */
const VDOT_TOLERANCE = 0.05;

function expectWithin(actual: number, expected: number, tolerance: number, label: string) {
  expect(Number.isFinite(actual), `${label}: expected a finite VDOT, got ${actual}`).toBe(true);
  const delta = Math.abs(actual - expected);
  expect(
    delta,
    `${label}: |${actual} - ${expected}| = ${delta} > ${tolerance}`,
  ).toBeLessThanOrEqual(tolerance);
}

/**
 * AC-F01-3 table: pairs Appendix C does not list, values recomputed from §3.2.
 * Includes one 5 km case and one 10 km case (card requirement) plus the
 * extreme/underflow shapes named in §"Required Test Coverage".
 */
const INDEPENDENT_TABLE: ReadonlyArray<
  readonly [distance_m: number, time_s: number, vdot: number]
> = [
  [5000, 1500, 38.3093629077], // 5 km in 25:00
  [5000, 1800, 30.8219799245], // 5 km in 30:00
  [10_000, 2400, 51.944082668], // 10 km in 40:00
  [10_000, 3600, 32.2803897612], // 10 km in 60:00
  [400, 60, 68.8661543945], // 400 m in 60 s
  [1500, 300, 54.4566109826], // 1500 m in 5:00
  [21_097.5, 7200, 36.4591586879], // half marathon in 2:00:00
  [42_195, 21_600, 22.6846175608], // marathon in 6:00:00 (exp underflow path)
];

describe('AC-F01-1 — Appendix C row 1: half marathon 21097.5 m in 8542 s is VDOT 29.72 ± 0.05', () => {
  it('matches the Appendix C row 1 VDOT', () => {
    expectWithin(vdotFromResult(21_097.5, 8542), 29.72, VDOT_TOLERANCE, 'AppC row 1');
  });

  it('is also the owner half marathon of Appendix A (§3.3b worked example)', () => {
    expectWithin(
      vdotFromResult(21_097.5, 8542),
      29.7247719838,
      VDOT_TOLERANCE,
      'Appendix A half marathon',
    );
  });

  it('does not round the result to the printed two decimals (REQ-F01-3)', () => {
    const value = vdotFromResult(21_097.5, 8542);
    expect(value, 'the VDOT must stay unrounded (the UI rounds)').not.toBe(29.72);
    expect(value * 100 - Math.round(value * 100)).not.toBe(0);
  });
});

describe('AC-F01-2 — Appendix C row 4: marathon 42195 m in 14400 s is VDOT 37.90 ± 0.05', () => {
  it('matches the Appendix C row 4 VDOT', () => {
    expectWithin(vdotFromResult(42_195, 14_400), 37.9, VDOT_TOLERANCE, 'AppC row 4');
  });

  it('does not round the result to the printed two decimals (REQ-F01-3)', () => {
    const value = vdotFromResult(42_195, 14_400);
    expect(value, 'the VDOT must stay unrounded (the UI rounds)').not.toBe(37.9);
    expect(value * 100 - Math.round(value * 100)).not.toBe(0);
  });
});

describe('AC-F01-3 — §3.2 formula fidelity on pairs Appendix C does not list', () => {
  it('has an independent table with at least four pairs, one 5 km and one 10 km case', () => {
    expect(INDEPENDENT_TABLE.length).toBeGreaterThanOrEqual(4);
    expect(INDEPENDENT_TABLE.some(([distance]) => distance === 5000)).toBe(true);
    expect(INDEPENDENT_TABLE.some(([distance]) => distance === 10_000)).toBe(true);
  });

  it.each(INDEPENDENT_TABLE)(
    'vdotFromResult(%s m, %s s) is within ±0.05 of the §3.2 recomputation',
    (distance_m, time_s, expected) => {
      expectWithin(
        vdotFromResult(distance_m, time_s),
        expected,
        VDOT_TOLERANCE,
        `${distance_m} m / ${time_s} s`,
      );
    },
  );

  it('uses minutes inside pct and meters per minute inside vo2 (the classic unit bug)', () => {
    // A seconds-in-pct or km-per-minute implementation misses the same rows by
    // far more than the Appendix tolerance; these two rows bracket the check.
    expectWithin(vdotFromResult(5000, 1500), 38.3093629077, VDOT_TOLERANCE, '5 km / 25:00');
    expectWithin(vdotFromResult(42_195, 21_600), 22.6846175608, VDOT_TOLERANCE, '6 h marathon');
  });

  it('returns a number with the contracted arity (REQ-F01-3 signature)', () => {
    expect(vdotFromResult.length).toBe(2);
    expect(typeof vdotFromResult(5000, 1500)).toBe('number');
  });
});
