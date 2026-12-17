import { describe, expect, it } from 'vitest';

import { vdotFromResult } from './vdot';

/** Appendix C tolerance for a VDOT value (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const VDOT_TOLERANCE = 0.05;

/**
 * Captures whatever a call throws, so a test can assert the error's class *and* its message
 * (a `toThrow(RegExp)` alone would not prove that nothing else escapes).
 */
function errorFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('vdotFromResult — Appendix C anchors (§3.2)', () => {
  it('VDOT of the owner half marathon 21097.5 m in 8542 s (2:22:22) is 29.72', () => {
    const vdot = vdotFromResult(21_097.5, 8542);
    expect(Math.abs(vdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('VDOT of a 42195 m marathon in 14400 s (4:00:00) is 37.90', () => {
    const vdot = vdotFromResult(42_195, 14_400);
    expect(Math.abs(vdot - 37.9)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('is not rounded (the UI rounds; DR-37)', () => {
    const vdot = vdotFromResult(21_097.5, 8542);
    expect(vdot).not.toBe(Math.round(vdot * 100) / 100);
    expect(vdot).toBeGreaterThan(29.72);
  });
});

describe('vdotFromResult — formula fidelity on inputs the Appendix does not list', () => {
  // Independently recomputed from the §3.2 formulas with a separate script (a 5 km and a
  // 10 km case included, as AC-F01-3 requires of the implementation's own vector set).
  it.each([
    [5000, 1800, 30.822], // 5K 30:00
    [5000, 1200, 49.8062], // 5K 20:00
    [10_000, 3600, 32.2804], // 10K 1:00:00
    [400, 60, 68.8662], // 400 m in 60 s
    [21_097.5, 7200, 36.4592], // half marathon 2:00:00
    [42_195, 21_600, 22.6846], // 6-hour marathon: exp() underflows, still finite
  ])('%s m in %s s is %s', (distance_m, time_s, expected) => {
    expect(Math.abs(vdotFromResult(distance_m, time_s) - expected)).toBeLessThanOrEqual(
      VDOT_TOLERANCE,
    );
  });
});

describe('vdotFromResult — monotonicity', () => {
  it('a faster time at a fixed distance strictly raises the VDOT (5 cases)', () => {
    const distance_m = 5000;
    const times_s = [2100, 1800, 1500, 1200, 900];
    const vdots = times_s.map((time_s) => vdotFromResult(distance_m, time_s));

    for (let index = 1; index < vdots.length; index += 1) {
      expect(vdots[index]).toBeGreaterThan(vdots[index - 1]);
    }
  });

  it('a longer distance in a fixed time strictly raises the VDOT (5 cases)', () => {
    const time_s = 3600;
    const distancesM = [1000, 5000, 10_000, 21_097.5, 42_195];
    const vdots = distancesM.map((distance_m) => vdotFromResult(distance_m, time_s));

    for (let index = 1; index < vdots.length; index += 1) {
      expect(vdots[index]).toBeGreaterThan(vdots[index - 1]);
    }
  });
});

describe('vdotFromResult — accepted boundaries', () => {
  it('accepts the smallest positive distance and time (1 m in 1 s)', () => {
    const vdot = vdotFromResult(1, 1);
    expect(Number.isFinite(vdot)).toBe(true);
    expect(Math.abs(vdot - 5.212)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('accepts a 400 m / 60 s pair and returns a finite VDOT', () => {
    expect(Number.isFinite(vdotFromResult(400, 60))).toBe(true);
  });

  it('accepts time_s = 1 for a 5 km distance', () => {
    expect(Number.isFinite(vdotFromResult(5000, 1))).toBe(true);
  });

  it('accepts the exact DR-18 sanity ceilings (200 000 m, 604 800 s) without clamping', () => {
    const vdot = vdotFromResult(200_000, 604_800);
    expect(Number.isFinite(vdot)).toBe(true);
    // The formula is applied as written: at walking pace the quadratic term makes vo2
    // negative, and the value is returned unrounded and unclamped (no silent clamp, DR-37).
    expect(Math.abs(vdot - -1.1785)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('rejects one meter / one second past the ceilings', () => {
    expect(() => vdotFromResult(200_001, 604_800)).toThrow(RangeError);
    expect(() => vdotFromResult(200_000, 604_801)).toThrow(RangeError);
  });
});

describe('vdotFromResult — invalid input', () => {
  it.each([
    [0, 8542],
    [-1, 8542],
    [Number.NaN, 8542],
    [Number.POSITIVE_INFINITY, 8542],
    [Number.NEGATIVE_INFINITY, 8542],
    [200_001, 8542],
    [21_097.5, 0],
    [21_097.5, -1],
    [21_097.5, Number.NaN],
    [21_097.5, Number.POSITIVE_INFINITY],
    [21_097.5, Number.NEGATIVE_INFINITY],
    [21_097.5, 604_801],
  ])('throws RangeError for (%s, %s)', (distance_m, time_s) => {
    expect(() => vdotFromResult(distance_m, time_s)).toThrow(RangeError);
  });

  it('names the offending argument and its value in the message', () => {
    expect(errorFrom(() => vdotFromResult(0, 8542))).toMatchObject({ name: 'RangeError' });
    expect(() => vdotFromResult(0, 8542)).toThrow(/distance_m/);
    expect(() => vdotFromResult(0, 8542)).toThrow(/received 0\b/);

    expect(() => vdotFromResult(Number.NaN, 8542)).toThrow(/distance_m/);
    expect(() => vdotFromResult(Number.NaN, 8542)).toThrow(/received NaN/);

    expect(() => vdotFromResult(200_001, 8542)).toThrow(/distance_m/);
    expect(() => vdotFromResult(200_001, 8542)).toThrow(/received 200001/);

    expect(() => vdotFromResult(21_097.5, 0)).toThrow(/time_s/);
    expect(() => vdotFromResult(21_097.5, 0)).toThrow(/received 0\b/);

    expect(() => vdotFromResult(21_097.5, -1)).toThrow(/time_s/);
    expect(() => vdotFromResult(21_097.5, -1)).toThrow(/received -1\b/);

    expect(() => vdotFromResult(21_097.5, 604_801)).toThrow(/time_s/);
    expect(() => vdotFromResult(21_097.5, 604_801)).toThrow(/received 604801/);
  });

  it('rejects non-numeric arguments (a cast in the test only) with RangeError', () => {
    const notANumber = '8542' as unknown as number;
    expect(() => vdotFromResult(21_097.5, notANumber)).toThrow(RangeError);
    expect(() => vdotFromResult(notANumber, 8542)).toThrow(RangeError);
    for (const value of [null, undefined, {}, [], true, 8542n]) {
      expect(() => vdotFromResult(value as unknown as number, 8542)).toThrow(RangeError);
      expect(() => vdotFromResult(21_097.5, value as unknown as number)).toThrow(RangeError);
    }
  });

  it('never throws anything other than RangeError', () => {
    const invalidPairs: ReadonlyArray<readonly [unknown, unknown]> = [
      [0, 8542],
      [-1, -1],
      [Number.NaN, Number.NaN],
      [Number.POSITIVE_INFINITY, 8542],
      [200_001, 604_801],
      ['5000', '8542'],
      [undefined, null],
    ];

    for (const [distance_m, time_s] of invalidPairs) {
      const error = errorFrom(() => vdotFromResult(distance_m as number, time_s as number));
      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
      expect(error).not.toBeUndefined();
    }
  });

  it('never returns NaN or Infinity for accepted input', () => {
    const pairs: ReadonlyArray<readonly [number, number]> = [
      [1, 1],
      [1, 604_800],
      [200_000, 1],
      [200_000, 604_800],
      [5, 0.5],
      [21_097.5, 8542],
      [42_195, 14_400],
      [42_195, 21_600],
      [400, 60],
    ];

    for (const [distance_m, time_s] of pairs) {
      const vdot = vdotFromResult(distance_m, time_s);
      expect(Number.isFinite(vdot)).toBe(true);
      expect(Number.isNaN(vdot)).toBe(false);
    }
  });
});

describe('vdotFromResult — determinism', () => {
  it('returns the identical Number for identical arguments', () => {
    const first = vdotFromResult(21_097.5, 8542);
    for (let repeat = 0; repeat < 5; repeat += 1) {
      expect(Object.is(vdotFromResult(21_097.5, 8542), first)).toBe(true);
    }
    expect(Object.is(vdotFromResult(42_195, 14_400), vdotFromResult(42_195, 14_400))).toBe(true);
  });

  it('does not carry state between calls (order independence)', () => {
    const forward = [5000, 10_000, 21_097.5, 42_195].map((distance_m) =>
      vdotFromResult(distance_m, 3600),
    );
    const backward = [42_195, 21_097.5, 10_000, 5000]
      .map((distance_m) => vdotFromResult(distance_m, 3600))
      .reverse();

    expect(backward).toEqual(forward);
  });
});
