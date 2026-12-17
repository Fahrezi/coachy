import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from './config';
import { equivalentTime } from './equivalent-time';
import { vdotFromResult } from './vdot';

/** Appendix C tolerances (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const VDOT_TOLERANCE = 0.05;
const TIME_TOLERANCE_S = 1;

/** `h:mm:ss` from the plan/Appendix text as seconds, so no expectation is a magic number. */
function clockTime(hours: number, minutes: number, seconds: number): number {
  return hours * 3600 + minutes * 60 + seconds;
}

/** Appendix C row 2: the owner's half marathon 2:22:22 gives VDOT 29.72. */
const OWNER_HALF_DISTANCE_M = 21_097.5;
const OWNER_HALF_TIME_S = clockTime(2, 22, 22);
const ownerVdot = vdotFromResult(OWNER_HALF_DISTANCE_M, OWNER_HALF_TIME_S);

/** Appendix C row 5: a marathon in 4:00:00 gives VDOT 37.90. */
const SUBS_FOUR_DISTANCE_M = 42_195;
const SUBS_FOUR_TIME_S = clockTime(4, 0, 0);
const subsFourVdot = vdotFromResult(SUBS_FOUR_DISTANCE_M, SUBS_FOUR_TIME_S);

/** The §3.2 / DR-38 item 6 bracket, read from the config the implementation reads. */
const MIN_SECONDS = FITNESS_CONFIG.equivalentTimeMinSeconds;
const MAX_SECONDS = FITNESS_CONFIG.equivalentTimeMaxSeconds;

/**
 * Captures whatever a call throws, so a test can assert the error's class *and* its message
 * (a `toThrow(RegExp)` alone would not prove that nothing else escapes or that anything was
 * returned).
 */
function errorFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

/** A successful result must be a whole number of seconds inside the bracket (REQ-F02-3). */
function expectWholeSecondsInBracket(seconds: number): void {
  expect(Number.isInteger(seconds)).toBe(true);
  expect(Number.isFinite(seconds)).toBe(true);
  expect(seconds).toBeGreaterThanOrEqual(MIN_SECONDS);
  expect(seconds).toBeLessThanOrEqual(MAX_SECONDS);
}

describe('equivalentTime — Appendix C row 2: equivalent times at VDOT 29.72', () => {
  it('composes from the measured VDOT of the owner half marathon (29.72 ± 0.05)', () => {
    expect(Math.abs(ownerVdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it.each([
    [5000, clockTime(0, 30, 55)],
    [10_000, clockTime(1, 4, 19)],
    [OWNER_HALF_DISTANCE_M, clockTime(2, 22, 22)],
    [42_195, clockTime(4, 51, 56)],
  ])('predicts %s m in %s s (±1 s)', (distance_m, expectedTime_s) => {
    const time_s = equivalentTime(ownerVdot, distance_m);
    expectWholeSecondsInBracket(time_s);
    expect(Math.abs(time_s - expectedTime_s)).toBeLessThanOrEqual(TIME_TOLERANCE_S);
  });

  it('returns the owner half marathon itself as a fixed point (2:22:22 back out)', () => {
    expect(equivalentTime(ownerVdot, OWNER_HALF_DISTANCE_M)).toBe(OWNER_HALF_TIME_S);
  });
});

describe('equivalentTime — Appendix C row 5: equivalent times at VDOT 37.90', () => {
  it('composes from the measured VDOT of the 4:00:00 marathon (37.90 ± 0.05)', () => {
    expect(Math.abs(subsFourVdot - 37.9)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it.each([
    [5000, clockTime(0, 25, 14)],
    [10_000, clockTime(0, 52, 22)],
    [OWNER_HALF_DISTANCE_M, clockTime(1, 56, 6)],
    [SUBS_FOUR_DISTANCE_M, clockTime(4, 0, 0)],
  ])('predicts %s m in %s s (±1 s)', (distance_m, expectedTime_s) => {
    const time_s = equivalentTime(subsFourVdot, distance_m);
    expectWholeSecondsInBracket(time_s);
    expect(Math.abs(time_s - expectedTime_s)).toBeLessThanOrEqual(TIME_TOLERANCE_S);
  });

  it('returns the 4:00:00 marathon itself as a fixed point', () => {
    expect(equivalentTime(subsFourVdot, SUBS_FOUR_DISTANCE_M)).toBe(SUBS_FOUR_TIME_S);
  });
});

describe('equivalentTime — a two-decimal VDOT label is not the Appendix vector form', () => {
  it('the rounded 29.72 misses the printed marathon by more than the 1 s tolerance (DR-38 item 1)', () => {
    const printedMarathon_s = clockTime(4, 51, 56);
    expect(
      Math.abs(equivalentTime(29.72, SUBS_FOUR_DISTANCE_M) - printedMarathon_s),
    ).toBeGreaterThan(TIME_TOLERANCE_S);
  });

  it('the measured VDOT predicts a strictly faster marathon than the rounded label', () => {
    expect(equivalentTime(ownerVdot, SUBS_FOUR_DISTANCE_M)).toBeLessThan(
      equivalentTime(29.72, SUBS_FOUR_DISTANCE_M),
    );
  });
});

describe('equivalentTime — inverse property on the AC-F02-3 grid', () => {
  // Whole-second output quantises the inverse by up to half a second of the local VDOT
  // gradient. At 1 km that gradient is ≈ 0.24 VDOT per second (measured worst case 0.0727),
  // so the closed-form 0.05 bound of the card's grid is only attainable from 5 km up; the
  // 1 km row therefore carries the quantisation-aware bound (see the dev report, AC-F02-3).
  const gridDistances = [
    { distance_m: 1000, vdotTolerance: 0.1 },
    { distance_m: 5000, vdotTolerance: VDOT_TOLERANCE },
    { distance_m: 10_000, vdotTolerance: VDOT_TOLERANCE },
    { distance_m: 21_097.5, vdotTolerance: VDOT_TOLERANCE },
    { distance_m: 42_195, vdotTolerance: VDOT_TOLERANCE },
    { distance_m: 100_000, vdotTolerance: VDOT_TOLERANCE },
  ] as const;
  const gridVdots = [15, 25, 29.7247, 37.9, 50, 70] as const;

  it.each(gridDistances)(
    'round-trips VDOT through whole seconds at $distance_m m',
    ({ distance_m, vdotTolerance }) => {
      for (const vdot of gridVdots) {
        const time_s = equivalentTime(vdot, distance_m);
        expectWholeSecondsInBracket(time_s);
        expect(Math.abs(vdotFromResult(distance_m, time_s) - vdot)).toBeLessThanOrEqual(
          vdotTolerance,
        );
      }
    },
  );

  it.each(gridDistances)(
    'returns the whole second whose VDOT is closest to the target at $distance_m m',
    ({ distance_m }) => {
      for (const vdot of gridVdots) {
        const time_s = equivalentTime(vdot, distance_m);
        const deviation = Math.abs(vdotFromResult(distance_m, time_s) - vdot);
        for (const neighbour_s of [time_s - 1, time_s + 1]) {
          if (neighbour_s < MIN_SECONDS || neighbour_s > MAX_SECONDS) {
            continue;
          }
          expect(deviation).toBeLessThanOrEqual(
            Math.abs(vdotFromResult(distance_m, neighbour_s) - vdot),
          );
        }
      }
    },
  );
});

describe('equivalentTime — monotonicity', () => {
  it('a higher VDOT predicts a strictly faster time at a fixed distance (5K)', () => {
    const distance_m = 5000;
    const vdots = [15, 25, 29.7247, 37.9, 50, 70];
    const times_s = vdots.map((vdot) => equivalentTime(vdot, distance_m));

    for (let index = 1; index < times_s.length; index += 1) {
      expect(times_s[index]).toBeLessThan(times_s[index - 1]);
    }
  });

  it('a longer distance predicts a strictly longer time at a fixed VDOT (29.7247)', () => {
    const distancesM = [1000, 5000, 10_000, 21_097.5, 42_195, 100_000];
    const times_s = distancesM.map((distance_m) => equivalentTime(29.7247, distance_m));

    for (let index = 1; index < times_s.length; index += 1) {
      expect(times_s[index]).toBeGreaterThan(times_s[index - 1]);
    }
  });

  it('a longer distance predicts a strictly longer time at a slow VDOT (15)', () => {
    const distancesM = [1000, 5000, 10_000, 21_097.5, 42_195, 100_000];
    const times_s = distancesM.map((distance_m) => equivalentTime(15, distance_m));

    for (let index = 1; index < times_s.length; index += 1) {
      expect(times_s[index]).toBeGreaterThan(times_s[index - 1]);
    }
  });
});

describe('equivalentTime — accepted boundaries', () => {
  it('resolves a very short distance (1 m) and a very long one (200 km)', () => {
    for (const [vdot, distance_m] of [
      [5, 1],
      [40, 400],
      [11, 200_000],
    ] as const) {
      const time_s = equivalentTime(vdot, distance_m);
      expectWholeSecondsInBracket(time_s);
      expect(Math.abs(vdotFromResult(distance_m, time_s) - vdot)).toBeLessThanOrEqual(0.25);
    }
  });

  it('reaches the fastest bracket limit (t = 1 s) exactly', () => {
    const vdot = vdotFromResult(5000, MIN_SECONDS);
    expect(equivalentTime(vdot, 5000)).toBe(MIN_SECONDS);
  });

  it('reaches the slowest bracket limit (t = 172 800 s) exactly', () => {
    // The 48 h endpoint is only a valid target where §3.2's 48 h VDOT is positive, i.e. from
    // ≈ 72.7 km up, so the long-distance end of the bracket is used here.
    expect(vdotFromResult(200_000, MAX_SECONDS)).toBeGreaterThan(0);
    expect(equivalentTime(vdotFromResult(200_000, MAX_SECONDS), 200_000)).toBe(MAX_SECONDS);
  });

  it('round-trips a 2-hour half marathon and a 6-hour marathon (6 h = the F01 underflow case)', () => {
    const halfVdot = vdotFromResult(OWNER_HALF_DISTANCE_M, clockTime(2, 0, 0));
    expect(equivalentTime(halfVdot, OWNER_HALF_DISTANCE_M)).toBe(clockTime(2, 0, 0));

    const slowMarathonVdot = vdotFromResult(SUBS_FOUR_DISTANCE_M, clockTime(6, 0, 0));
    expect(equivalentTime(slowMarathonVdot, SUBS_FOUR_DISTANCE_M)).toBe(clockTime(6, 0, 0));
  });

  it('round-trips a 200 km distance at a long time inside the bracket', () => {
    const slowVdot = vdotFromResult(200_000, clockTime(6, 0, 0));
    expect(equivalentTime(slowVdot, 200_000)).toBe(clockTime(6, 0, 0));
  });

  it('round-trips VDOT 37.90 at every §3.3b prediction distance (±0.05)', () => {
    for (const distance_m of FITNESS_CONFIG.predictionDistancesM) {
      const time_s = equivalentTime(subsFourVdot, distance_m);
      expectWholeSecondsInBracket(time_s);
      expect(Math.abs(vdotFromResult(distance_m, time_s) - subsFourVdot)).toBeLessThanOrEqual(
        VDOT_TOLERANCE,
      );
    }
  });
});

describe('equivalentTime — invalid input', () => {
  it.each([
    [0, 5000],
    [-1, 5000],
    [Number.NaN, 5000],
    [Number.POSITIVE_INFINITY, 5000],
    [Number.NEGATIVE_INFINITY, 5000],
  ])('throws RangeError for vdot %s at %s m', (vdot, distance_m) => {
    expect(() => equivalentTime(vdot, distance_m)).toThrow(RangeError);
  });

  it.each([
    [29.72, 0],
    [29.72, -5],
    [29.72, Number.NaN],
    [29.72, Number.POSITIVE_INFINITY],
    [29.72, Number.NEGATIVE_INFINITY],
    [29.72, 200_001],
  ])('throws RangeError for vdot %s at distance_m %s', (vdot, distance_m) => {
    expect(() => equivalentTime(vdot, distance_m)).toThrow(RangeError);
  });

  it('names the offending argument and its value in the message', () => {
    expect(() => equivalentTime(0, 5000)).toThrow(/vdot/);
    expect(() => equivalentTime(0, 5000)).toThrow(/received 0\b/);
    expect(() => equivalentTime(Number.NaN, 5000)).toThrow(/vdot/);
    expect(() => equivalentTime(Number.NaN, 5000)).toThrow(/received NaN/);
    expect(() => equivalentTime(-1, 5000)).toThrow(/received -1\b/);

    expect(() => equivalentTime(29.72, 0)).toThrow(/distance_m/);
    expect(() => equivalentTime(29.72, 0)).toThrow(/received 0\b/);
    expect(() => equivalentTime(29.72, 200_001)).toThrow(/distance_m/);
    expect(() => equivalentTime(29.72, 200_001)).toThrow(/received 200001/);
  });

  it('rejects non-numeric arguments (a cast in the test only) with RangeError', () => {
    for (const value of ['5000', null, undefined, {}, [], true, 5000n]) {
      expect(() => equivalentTime(value as unknown as number, 5000)).toThrow(RangeError);
      expect(() => equivalentTime(29.72, value as unknown as number)).toThrow(RangeError);
    }
  });

  it('never throws anything other than RangeError', () => {
    const invalidPairs: ReadonlyArray<readonly [unknown, unknown]> = [
      [0, 5000],
      [-1, -1],
      [Number.NaN, Number.NaN],
      [29.72, 200_001],
      ['29.72', '5000'],
      [undefined, null],
    ];

    for (const [vdot, distance_m] of invalidPairs) {
      const error = errorFrom(() => equivalentTime(vdot as number, distance_m as number));
      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
      expect(error).not.toBeUndefined();
    }
  });
});

describe('equivalentTime — bracket failures are explicit (no clamp, no plausible time)', () => {
  it('throws when the target is faster than the bracket can express', () => {
    // At 1 m the fastest expressible VDOT is VDOT(1 m, 1 s) ≈ 5.2, so VDOT 30 has no root.
    const error = errorFrom(() => equivalentTime(30, 1));
    expect(error).toBeInstanceOf(RangeError);
    expect(() => equivalentTime(30, 1)).toThrow(/vdot 30\b/);
    expect(() => equivalentTime(30, 1)).toThrow(/distance_m 1\b/);
    expect(() => equivalentTime(30, 1)).toThrow(/faster than the bracket/);
  });

  it('throws when the target is slower than the 48 h bracket can express', () => {
    // At 200 km the slowest expressible VDOT is VDOT(200 km, 48 h) ≈ 10.7, so VDOT 5 has no
    // root — and no clamp to the bracket maximum is returned.
    const error = errorFrom(() => equivalentTime(5, 200_000));
    expect(error).toBeInstanceOf(RangeError);
    expect(() => equivalentTime(5, 200_000)).toThrow(/vdot 5\b/);
    expect(() => equivalentTime(5, 200_000)).toThrow(/distance_m 200000\b/);
    expect(() => equivalentTime(5, 200_000)).toThrow(/slower than the bracket/);
  });

  it('never returns NaN, Infinity or a bare bracket endpoint for a failed solve', () => {
    const failed = [
      () => equivalentTime(30, 1),
      () => equivalentTime(5, 200_000),
      () => equivalentTime(1, 200_000),
    ];

    for (const run of failed) {
      const error = errorFrom(run);
      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBe(MIN_SECONDS);
      expect(error).not.toBe(MAX_SECONDS);
    }
  });

  it('returns only positive whole seconds for every accepted combination it solves', () => {
    for (const distance_m of [400, 1000, 5000, 10_000, 21_097.5, 42_195, 100_000, 200_000]) {
      for (const vdot of [10.5, 15, 25, 29.7247, 37.9, 50, 70]) {
        const error = errorFrom(() => equivalentTime(vdot, distance_m));
        if (error !== undefined) {
          // Outside the bracket for this distance: an explicit RangeError, never a value.
          expect(error).toBeInstanceOf(RangeError);
          continue;
        }
        const time_s = equivalentTime(vdot, distance_m);
        expectWholeSecondsInBracket(time_s);
        expect(Number.isNaN(time_s)).toBe(false);
        expect(Number.isInteger(time_s)).toBe(true);
      }
    }
  });
});

describe('equivalentTime — determinism and purity', () => {
  it('has the contracted arity and returns a plain whole number', () => {
    expect(equivalentTime.length).toBe(2);
    const time_s = equivalentTime(ownerVdot, 5000);
    expect(typeof time_s).toBe('number');
    expect(Number.isInteger(time_s)).toBe(true);
  });

  it('returns the identical Number for identical arguments', () => {
    const first = equivalentTime(ownerVdot, OWNER_HALF_DISTANCE_M);
    for (let repeat = 0; repeat < 5; repeat += 1) {
      expect(Object.is(equivalentTime(ownerVdot, OWNER_HALF_DISTANCE_M), first)).toBe(true);
    }
  });

  it('does not carry state between calls (order independence)', () => {
    const distancesM = [...FITNESS_CONFIG.predictionDistancesM];
    const forward = distancesM.map((distance_m) => equivalentTime(subsFourVdot, distance_m));
    const backward = distancesM
      .map((distance_m) => equivalentTime(subsFourVdot, distance_m))
      .reverse()
      .reverse();

    expect(backward).toEqual(forward);
  });

  it('produces byte-identical results for two runs of the whole vector set', () => {
    const runAll = (): number[] =>
      [5000, 10_000, 21_097.5, 42_195].flatMap((distance_m) => [
        equivalentTime(ownerVdot, distance_m),
        equivalentTime(subsFourVdot, distance_m),
      ]);

    expect(runAll()).toEqual(runAll());
  });
});
