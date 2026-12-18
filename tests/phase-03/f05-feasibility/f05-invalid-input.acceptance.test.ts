/**
 * F05 QA acceptance — AC-F05-6 input guards and the accepted endpoints.
 *
 * Every enumerated invalid input throws a `RangeError` naming the argument and
 * (where the card says so) the offending value: `weeksAvailable` `0` / `-1` /
 * `1.5` / `NaN`; `currentVdot` `0` / `-1` / `NaN`; `goalDistance` `0` /
 * `200_001`; `goalTime` `0` / `604_801`. Also the non-finite and negative
 * neighbours, the accepted endpoints (1 m, 200 000 m, 604 800 s, 1 week), and
 * the invariant that no successful result contains `NaN` or `Infinity`.
 * Security: numeric positions reject script payloads (numbers and enum ids
 * only — no text interpreted).
 */
import { describe, expect, it } from 'vitest';

import { feasibility } from '../../../packages/fitness/src/feasibility';

const VALID = [30, 42_195, 14_400, 30] as const;
const [VALID_VDOT, VALID_DISTANCE, VALID_TIME, VALID_WEEKS] = VALID;

function captureError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
}

function expectRangeErrorNaming(fn: () => unknown, argument: string, value: unknown): void {
  const error = captureError(fn);

  expect(error).toBeInstanceOf(RangeError);
  const message = (error as RangeError).message;
  expect(message, `message must name ${argument}: ${message}`).toContain(argument);
  expect(message, `message must name the value ${String(value)}: ${message}`).toContain(
    String(value),
  );
}

describe('AC-F05-6 — weeksAvailable must be a positive integer', () => {
  it.each([0, -1, 1.5, Number.NaN, 2.5, -0.5, Number.POSITIVE_INFINITY])(
    'weeksAvailable %s throws RangeError naming the argument and value',
    (weeks) => {
      expectRangeErrorNaming(
        () => feasibility(VALID_VDOT, VALID_DISTANCE, VALID_TIME, weeks),
        'weeksAvailable',
        weeks,
      );
    },
  );

  it('-0 throws as a non-positive integer', () => {
    const error = captureError(() => feasibility(VALID_VDOT, VALID_DISTANCE, VALID_TIME, -0));

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('weeksAvailable');
  });

  it('no division by zero: every invalid weeks value throws before arithmetic', () => {
    for (const weeks of [0, -1, 1.5, Number.NaN]) {
      expect(() => feasibility(VALID_VDOT, VALID_DISTANCE, VALID_TIME, weeks)).toThrow(RangeError);
    }
  });
});

describe('AC-F05-6 — currentVdot must be finite and positive', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'currentVdot %s throws RangeError naming the argument and value',
    (vdot) => {
      expectRangeErrorNaming(
        () => feasibility(vdot, VALID_DISTANCE, VALID_TIME, VALID_WEEKS),
        'currentVdot',
        vdot,
      );
    },
  );
});

describe('AC-F05-6 — goalDistance bounds', () => {
  it.each([0, -1, 200_001, Number.NaN, Number.POSITIVE_INFINITY, 1e9])(
    'goalDistance %s throws RangeError naming the argument and value',
    (distance) => {
      expectRangeErrorNaming(
        () => feasibility(VALID_VDOT, distance, VALID_TIME, VALID_WEEKS),
        'goalDistance',
        distance,
      );
    },
  );

  it('accepts the exact endpoints 1 m and 200 000 m', () => {
    expect(() => feasibility(VALID_VDOT, 1, 1, VALID_WEEKS)).not.toThrow();
    expect(() => feasibility(VALID_VDOT, 200_000, 172_800, VALID_WEEKS)).not.toThrow();
  });
});

describe('AC-F05-6 — goalTime bounds', () => {
  it.each([0, -1, 604_801, Number.NaN, Number.POSITIVE_INFINITY])(
    'goalTime %s throws RangeError naming the argument and value',
    (time) => {
      expectRangeErrorNaming(
        () => feasibility(VALID_VDOT, VALID_DISTANCE, time, VALID_WEEKS),
        'goalTime',
        time,
      );
    },
  );

  it('accepts the exact ceiling 604 800 s', () => {
    expect(() => feasibility(VALID_VDOT, 42_195, 604_800, VALID_WEEKS)).not.toThrow();
    expect(() => feasibility(VALID_VDOT, 5_000, 604_800, VALID_WEEKS)).not.toThrow();
  });

  it('accepts weeksAvailable === 1', () => {
    const result = feasibility(VALID_VDOT, VALID_DISTANCE, VALID_TIME, 1);

    expect(Number.isFinite(result.neededRate)).toBe(true);
    expect(result.bGoalTable).toHaveLength(5);
  });
});

describe('AC-F05-6 — no NaN / Infinity in any successful result', () => {
  it('a valid grid produces only finite numbers and positive whole-second times', () => {
    const grid = [
      [15, 1, 1, 1],
      [29.72477198378049, 5000, 2400, 30],
      [37.9, 42_195, 14_400, 30],
      [70, 200_000, 172_800, 52],
      [25, 100, 60, 4],
      [45, 21_097.5, 7200, 12],
    ] as const;

    for (const [vdot, distance, time, weeks] of grid) {
      const result = feasibility(vdot, distance, time, weeks);

      for (const [key, value] of Object.entries(result)) {
        if (key === 'bGoalTable' || key === 'label') {
          continue;
        }
        expect(Number.isFinite(value), `${key} must be finite`).toBe(true);
      }
      expect(Number.isFinite(result.goalVdot)).toBe(true);
      expect(Number.isFinite(result.neededGain)).toBe(true);
      expect(Number.isFinite(result.neededRate)).toBe(true);

      for (const row of result.bGoalTable) {
        expect(Number.isFinite(row.ratePerWeek)).toBe(true);
        expect(Number.isFinite(row.vdotAfterWeeks)).toBe(true);
        for (const key of ['fiveKTime_s', 'tenKTime_s', 'halfTime_s', 'marathonTime_s'] as const) {
          expect(Number.isFinite(row[key]), `${key} finite`).toBe(true);
          expect(Number.isInteger(row[key]), `${key} integer`).toBe(true);
          expect(row[key]).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('AC-F05-6 — security: text/script payloads in numeric positions are rejected', () => {
  const payload = '"; process.exit(1); //<script>alert(1)</script>';

  it.each([
    ['currentVdot', [payload, VALID_DISTANCE, VALID_TIME, VALID_WEEKS]],
    ['goalDistance', [VALID_VDOT, payload, VALID_TIME, VALID_WEEKS]],
    ['goalTime', [VALID_VDOT, VALID_DISTANCE, payload, VALID_WEEKS]],
    ['weeksAvailable', [VALID_VDOT, VALID_DISTANCE, VALID_TIME, payload]],
  ])('%s rejects a string payload without executing it', (argument, args) => {
    let returned: unknown = 'no throw';
    let error: unknown = null;
    try {
      returned = (feasibility as (...values: unknown[]) => unknown)(...args);
    } catch (caught) {
      error = caught;
    }

    expect(returned).toBe('no throw');
    expect(error).toBeInstanceOf(RangeError);
    // The guard names the argument (REQ-F05-5); the offending text is only
    // echoed as data in the message and is never parsed or interpreted.
    expect((error as RangeError).message).toContain(argument);
  });

  it('null/undefined/boolean in numeric positions throw instead of computing', () => {
    for (const value of [null, undefined, true, {}]) {
      const error = captureError(() =>
        (feasibility as (...values: unknown[]) => unknown)(
          VALID_VDOT,
          VALID_DISTANCE,
          VALID_TIME,
          value,
        ),
      );

      expect(error).toBeInstanceOf(RangeError);
    }
  });
});
