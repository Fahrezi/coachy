/**
 * F02 QA acceptance — AC-F02-5 (as amended at DR-41 D) and the card's
 * boundary coverage.
 *
 * A very short distance (400 m, 1 m) and a very long one (200 000 m) resolve
 * inside the bracket; the bracket minimum t = 1 s is reachable exactly; the
 * bracket maximum t = 172 800 s is reachable at 200 000 m from the measured
 * slow limit (below ≈72.7 km §3.2's vo2(v) is negative and the vdot > 0 guard
 * fires, so the same 48 h attempt at 5 000 m / 42 195 m throws RangeError —
 * correct behaviour, not a defect). Every successful return is a positive
 * integer and never NaN/Infinity.
 *
 * Also covers the required boundary examples: a 2-hour half, a 6-hour
 * marathon and the slowest expressible VDOT inside the bracket.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const MIN_S = FITNESS_CONFIG.equivalentTimeMinSeconds;
const MAX_S = FITNESS_CONFIG.equivalentTimeMaxSeconds;

function captureThrown(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

function expectInBracket(value: number, label: string) {
  expect(Number.isFinite(value), `${label}: got ${value}`).toBe(true);
  expect(Number.isNaN(value), `${label}: got NaN`).toBe(false);
  expect(Number.isInteger(value), `${label}: not a whole second (${value})`).toBe(true);
  expect(value, `${label}: got ${value}`).toBeGreaterThanOrEqual(MIN_S);
  expect(value, `${label}: got ${value}`).toBeLessThanOrEqual(MAX_S);
}

describe('AC-F02-5 — edges resolve inside the bracket', () => {
  it('resolves a very short distance (400 m)', () => {
    expectInBracket(equivalentTime(30, 400), '400 m / VDOT 30');

    const roundTrip = equivalentTime(vdotFromResult(400, 60), 400);
    expectInBracket(roundTrip, '400 m fixed point');
    expect(Math.abs(roundTrip - 60)).toBeLessThanOrEqual(1);
  });

  it('resolves the smallest distance (1 m) with an in-bracket target', () => {
    expect(vdotFromResult(1, 1)).toBeGreaterThan(5);
    expectInBracket(equivalentTime(5, 1), '1 m / VDOT 5');
  });

  it('resolves a very long distance (200 000 m)', () => {
    expectInBracket(equivalentTime(30, 200_000), '200 km / VDOT 30');
    expect(equivalentTime(30, 200_000)).toBeGreaterThan(0);
  });

  it('reaches the bracket minimum t = 1 s exactly', () => {
    const target = vdotFromResult(5000, 1);
    const actual = equivalentTime(target, 5000);

    expect(actual).toBe(MIN_S);
  });

  it('reaches the bracket maximum t = 172 800 s at 200 000 m', () => {
    const slowLimit = vdotFromResult(200_000, MAX_S);

    expect(slowLimit).toBeGreaterThan(0);
    expect(equivalentTime(slowLimit, 200_000)).toBe(MAX_S);

    // Just inside the slow limit (a slightly faster target) stays in bracket
    // and strictly below the 48 h endpoint.
    const inside = equivalentTime(slowLimit + 0.01, 200_000);
    expectInBracket(inside, '200 km just inside the slow limit');
    expect(inside).toBeLessThan(MAX_S);
  });

  it('a 48 h attempt at 5 000 m throws RangeError from the vdot > 0 guard', () => {
    const slow5k = vdotFromResult(5000, MAX_S);

    expect(slow5k).toBeLessThan(0);

    const thrown = captureThrown(() => equivalentTime(slow5k, 5000));
    expect(thrown, 'expected RangeError').toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    expect((thrown as RangeError).message).toContain('vdot');
  });

  it('a 48 h attempt at 42 195 m throws RangeError from the vdot > 0 guard', () => {
    const slowMarathon = vdotFromResult(42_195, MAX_S);

    expect(slowMarathon).toBeLessThan(0);

    const thrown = captureThrown(() => equivalentTime(slowMarathon, 42_195));
    expect(thrown, 'expected RangeError').toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);
    expect((thrown as RangeError).message).toContain('vdot');
  });
});

describe('AC-F02-5 — targets outside the bracket throw RangeError naming the arguments', () => {
  it('fast side: a target above the bracket maximum VDOT', () => {
    const target = vdotFromResult(5000, MIN_S) + 1;
    const thrown = captureThrown(() => equivalentTime(target, 5000));

    expect(thrown).toBeInstanceOf(RangeError);
    expect((thrown as RangeError).message).toContain('vdot');
    expect((thrown as RangeError).message).toContain('distance_m');
  });

  it('slow side: a target below the bracket minimum VDOT at 200 km', () => {
    const slowLimit = vdotFromResult(200_000, MAX_S);
    const target = slowLimit - 1;

    expect(target).toBeGreaterThan(0);
    const thrown = captureThrown(() => equivalentTime(target, 200_000));

    expect(thrown).toBeInstanceOf(RangeError);
    expect((thrown as RangeError).message).toContain('vdot');
    expect((thrown as RangeError).message).toContain('distance_m');
  });
});

describe('AC-F02-5 — round trips on named boundary cases', () => {
  it('recovers a 2-hour half marathon within ±1 s', () => {
    const target = vdotFromResult(21_097.5, 7200);
    const actual = equivalentTime(target, 21_097.5);

    expectInBracket(actual, '2-hour half');
    expect(Math.abs(actual - 7200)).toBeLessThanOrEqual(1);
  });

  it('recovers a 6-hour marathon (the F01 underflow path) within ±1 s', () => {
    const target = vdotFromResult(42_195, 21_600);

    expect(Number.isFinite(target)).toBe(true);
    expect(Number.isNaN(target)).toBe(false);

    const actual = equivalentTime(target, 42_195);
    expectInBracket(actual, '6-hour marathon');
    expect(Math.abs(actual - 21_600)).toBeLessThanOrEqual(1);
  });

  it('never returns NaN/Infinity or a value outside the bracket on an edge grid', () => {
    const distances = [400, 5000, 10_000, 21_097.5, 42_195, 200_000];
    const vdots = [15, 29.7247, 50, 70];

    for (const distance_m of distances) {
      for (const vdot of vdots) {
        const actual = equivalentTime(vdot, distance_m);
        expectInBracket(actual, `v=${vdot}, d=${distance_m}`);
      }
    }
  });
});
