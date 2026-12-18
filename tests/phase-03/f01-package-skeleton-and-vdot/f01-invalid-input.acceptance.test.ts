/**
 * F01 QA acceptance — AC-F01-6 invalid input and REQ-F01-4 guards.
 *
 * Every rejected value must raise `RangeError` (never `TypeError`, never a
 * silent `NaN`/`Infinity`/`0`), and the message must name the argument and the
 * offending value (§3.2 / DR-18 sanity bounds).
 *
 * The casts below are test-only: the card requires the runtime guards to hold
 * for non-numeric input a TypeScript caller could still produce.
 */
import { describe, expect, it } from 'vitest';

import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const VALID_HALF = [21_097.5, 8542] as const;

interface Rejection {
  readonly label: string;
  readonly distance_m: number;
  readonly time_s: number;
  readonly argument: 'distance_m' | 'time_s';
  readonly valuePattern: RegExp;
}

const REJECTIONS: readonly Rejection[] = [
  { label: 'distance 0', distance_m: 0, time_s: 8542, argument: 'distance_m', valuePattern: /0/ },
  {
    label: 'distance -1',
    distance_m: -1,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /-1/,
  },
  {
    label: 'distance NaN',
    distance_m: NaN,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /NaN/,
  },
  {
    label: 'distance Infinity',
    distance_m: Infinity,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /Infinity/,
  },
  {
    label: 'distance -Infinity',
    distance_m: -Infinity,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /-Infinity/,
  },
  {
    label: 'distance 200001 m',
    distance_m: 200_001,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /200001/,
  },
  {
    label: 'distance -0',
    distance_m: -0,
    time_s: 8542,
    argument: 'distance_m',
    valuePattern: /0/,
  },
  { label: 'time 0', distance_m: 21_097.5, time_s: 0, argument: 'time_s', valuePattern: /0/ },
  { label: 'time -1', distance_m: 21_097.5, time_s: -1, argument: 'time_s', valuePattern: /-1/ },
  { label: 'time NaN', distance_m: 21_097.5, time_s: NaN, argument: 'time_s', valuePattern: /NaN/ },
  {
    label: 'time Infinity',
    distance_m: 21_097.5,
    time_s: Infinity,
    argument: 'time_s',
    valuePattern: /Infinity/,
  },
  {
    label: 'time -Infinity',
    distance_m: 21_097.5,
    time_s: -Infinity,
    argument: 'time_s',
    valuePattern: /-Infinity/,
  },
  {
    label: 'time 604801 s',
    distance_m: 21_097.5,
    time_s: 604_801,
    argument: 'time_s',
    valuePattern: /604801/,
  },
  {
    label: 'both ceilings +1',
    distance_m: 200_001,
    time_s: 604_801,
    argument: 'distance_m',
    valuePattern: /200001/,
  },
  {
    label: 'time -0',
    distance_m: 21_097.5,
    time_s: -0,
    argument: 'time_s',
    valuePattern: /0/,
  },
];

function captureThrown(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F01-6 — out-of-range and non-finite input throws RangeError', () => {
  it.each(REJECTIONS)('$label throws a RangeError naming $argument and the value', (rejection) => {
    const thrown = captureThrown(() => vdotFromResult(rejection.distance_m, rejection.time_s));

    expect(thrown, `${rejection.label} did not throw`).toBeInstanceOf(RangeError);
    expect(thrown).not.toBeInstanceOf(TypeError);

    const error = thrown as RangeError;
    expect(error.name).toBe('RangeError');
    expect(error.message).toContain(rejection.argument);
    expect(error.message).toMatch(rejection.valuePattern);
  });

  it('only RangeError ever escapes from the whole rejection matrix', () => {
    for (const rejection of REJECTIONS) {
      const thrown = captureThrown(() => vdotFromResult(rejection.distance_m, rejection.time_s));

      expect(thrown, `${rejection.label}: expected an error`).toBeDefined();
      expect(thrown instanceof RangeError, `${rejection.label}: ${String(thrown)}`).toBe(true);
    }
  });

  it('a valid call does not throw (control for the matrix above)', () => {
    expect(captureThrown(() => vdotFromResult(...VALID_HALF))).toBeUndefined();
  });
});

describe('AC-F01-6 — non-numeric input a casted caller can produce is rejected', () => {
  const NON_NUMERIC: readonly unknown[] = [
    '8542',
    '   ',
    null,
    undefined,
    {},
    [8542],
    true,
    false,
    8542n,
  ];

  it.each(NON_NUMERIC.map((value) => ({ value, label: String(value) })))(
    'distance_m = $label throws RangeError',
    ({ value }) => {
      const thrown = captureThrown(() => vdotFromResult(value as number, 8542));

      expect(thrown, `distance_m ${String(value)} did not throw`).toBeInstanceOf(RangeError);
      expect((thrown as RangeError).message).toContain('distance_m');
    },
  );

  it.each(NON_NUMERIC.map((value) => ({ value, label: String(value) })))(
    'time_s = $label throws RangeError',
    ({ value }) => {
      const thrown = captureThrown(() => vdotFromResult(21_097.5, value as number));

      expect(thrown, `time_s ${String(value)} did not throw`).toBeInstanceOf(RangeError);
      expect((thrown as RangeError).message).toContain('time_s');
    },
  );

  it('never leaks a TypeError or a non-RangeError from the non-numeric matrix', () => {
    for (const value of NON_NUMERIC) {
      for (const action of [
        () => vdotFromResult(value as number, 8542),
        () => vdotFromResult(21_097.5, value as number),
      ]) {
        const thrown = captureThrown(action);
        expect(thrown instanceof RangeError, `${String(value)}: ${String(thrown)}`).toBe(true);
      }
    }
  });
});

describe('AC-F01-6 / security — untrusted text never reaches the arithmetic', () => {
  const PAYLOADS = [
    '<script>alert(1)</script>',
    '8542; process.exit(1)',
    "'; DROP TABLE users; --",
    '${__proto__}',
    '0x10',
    '1e400',
  ];

  it.each(PAYLOADS.map((payload) => ({ payload })))(
    'the payload $payload in either argument throws RangeError and is never evaluated',
    ({ payload }) => {
      for (const action of [
        () => vdotFromResult(payload as unknown as number, 8542),
        () => vdotFromResult(21_097.5, payload as unknown as number),
      ]) {
        const thrown = captureThrown(action);
        expect(thrown, `${payload} did not throw`).toBeInstanceOf(RangeError);
      }

      // Nothing was executed and no state changed: a valid call still works.
      expect(vdotFromResult(...VALID_HALF)).toBeGreaterThan(0);
    },
  );
});

describe('AC-F01-6 — no accepted call returns NaN or Infinity', () => {
  it('the guard does not let ±Infinity through as a result', () => {
    // Near-ceiling products are the only way a finite input could overflow the
    // formula; assert the returned value is a real number for every edge.
    for (const [distance_m, time_s] of [
      [200_000, 1],
      [1, 1],
      [200_000, 604_800],
      [1, 604_800],
      [5, 1],
    ] as ReadonlyArray<readonly [number, number]>) {
      const value = vdotFromResult(distance_m, time_s);
      expect(Number.isNaN(value), `${distance_m}/${time_s} returned NaN`).toBe(false);
      expect(Number.isFinite(value), `${distance_m}/${time_s} returned ${value}`).toBe(true);
    }
  });
});
