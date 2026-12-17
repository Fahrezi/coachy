import { describe, expect, it } from 'vitest';

import { trainingPaces, type TrainingPaces } from './paces';
import { vdotFromResult } from './vdot';

/** Appendix C pace tolerance: ±2 s/km (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const PACE_TOLERANCE_S_PER_KM = 2;

/** Appendix C VDOT tolerance. */
const VDOT_TOLERANCE = 0.05;

/** The six contracted keys, in the contracted order (REQ-F03-1). */
const PACE_KEYS = [
  'easySlow',
  'easyFast',
  'marathon',
  'threshold',
  'interval',
  'repetition',
] as const satisfies readonly (keyof TrainingPaces)[];

/** `m:ss` from the Appendix text as seconds per kilometre, so no expectation is a magic number. */
function clockPace(minutes: number, seconds: number): number {
  return minutes * 60 + seconds;
}

/** Captures whatever a call throws, so a test can assert its class and message. */
function errorFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

interface AppendixPaceRow {
  easyRange: readonly [
    fastMinutes: number,
    fastSeconds: number,
    slowMinutes: number,
    slowSeconds: number,
  ];
  marathon: readonly [minutes: number, seconds: number];
  threshold: readonly [minutes: number, seconds: number];
  interval: readonly [minutes: number, seconds: number];
  repetition: readonly [minutes: number, seconds: number];
}

/** Appendix C rows 3 and 6, written exactly as the Appendix prints them. */
const APPENDIX_ROWS: readonly { vdot: number; row: AppendixPaceRow }[] = [
  {
    vdot: 29.7,
    row: {
      easyRange: [7, 23, 8, 46],
      marathon: [6, 55],
      threshold: [6, 27],
      interval: [5, 55],
      repetition: [5, 36],
    },
  },
  {
    vdot: 37.9,
    row: {
      easyRange: [6, 6, 7, 17],
      marathon: [5, 41],
      threshold: [5, 19],
      interval: [4, 53],
      repetition: [4, 37],
    },
  },
];

/** Asserts each of the six paces is an integer within ±2 s/km of the Appendix row. */
function expectAppendixRow(actual: TrainingPaces, row: AppendixPaceRow): void {
  const expected: Record<keyof TrainingPaces, number> = {
    // Appendix C prints the easy range fast-slow (`easyFast`-`easySlow`).
    easyFast: clockPace(row.easyRange[0], row.easyRange[1]),
    easySlow: clockPace(row.easyRange[2], row.easyRange[3]),
    marathon: clockPace(row.marathon[0], row.marathon[1]),
    threshold: clockPace(row.threshold[0], row.threshold[1]),
    interval: clockPace(row.interval[0], row.interval[1]),
    repetition: clockPace(row.repetition[0], row.repetition[1]),
  };

  for (const key of PACE_KEYS) {
    const value = actual[key];
    expect(Number.isInteger(value), `${key} must be an integer, received ${value}`).toBe(true);
    expect(
      Math.abs(value - expected[key]),
      `${key} expected ${expected[key]} ± ${PACE_TOLERANCE_S_PER_KM}, received ${value}`,
    ).toBeLessThanOrEqual(PACE_TOLERANCE_S_PER_KM);
  }
}

/** Asserts the six keys appear in the contracted order, with no seventh key. */
function expectContractedKeys(paces: TrainingPaces): void {
  expect(Object.keys(paces)).toEqual([...PACE_KEYS]);
}

describe('trainingPaces — Appendix C rows 3 and 6', () => {
  it.each(APPENDIX_ROWS)('matches Appendix C at VDOT $vdot within ±2 s/km', ({ vdot, row }) => {
    expectAppendixRow(trainingPaces(vdot), row);
    expectContractedKeys(trainingPaces(vdot));
  });

  it('does not invert the easy range: easyFast < easySlow (§3.2, REQ-F03-3)', () => {
    for (const { vdot } of APPENDIX_ROWS) {
      const paces = trainingPaces(vdot);
      expect(paces.easyFast).toBeLessThan(paces.easySlow);
    }
  });
});

describe('trainingPaces — §3.3b composition at the measured owner VDOT', () => {
  const OWNER_HALF_DISTANCE_M = 21_097.5;
  const OWNER_HALF_TIME_S = 2 * 3600 + 22 * 60 + 22;
  const ownerVdot = vdotFromResult(OWNER_HALF_DISTANCE_M, OWNER_HALF_TIME_S);

  it('the measured owner VDOT is 29.72 ± 0.05', () => {
    expect(Math.abs(ownerVdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('reproduces the §3.3b easy range 7:23-8:46, marathon 6:55 and threshold 6:27 ±2 s/km', () => {
    const paces = trainingPaces(ownerVdot);

    expect(Math.abs(paces.easyFast - clockPace(7, 23))).toBeLessThanOrEqual(
      PACE_TOLERANCE_S_PER_KM,
    );
    expect(Math.abs(paces.easySlow - clockPace(8, 46))).toBeLessThanOrEqual(
      PACE_TOLERANCE_S_PER_KM,
    );
    expect(Math.abs(paces.marathon - clockPace(6, 55))).toBeLessThanOrEqual(
      PACE_TOLERANCE_S_PER_KM,
    );
    expect(Math.abs(paces.threshold - clockPace(6, 27))).toBeLessThanOrEqual(
      PACE_TOLERANCE_S_PER_KM,
    );
    expect(paces.easyFast).toBeLessThan(paces.easySlow);
  });
});

describe('trainingPaces — ordering and shape invariants (AC-F03-4)', () => {
  const vdotGrid = [15, 20, 29.7, 37.9, 50, 70];

  it.each(vdotGrid)(
    'VDOT %s yields six positive integers in strict easySlow > easyFast > marathon > threshold > interval > repetition order',
    (vdot) => {
      const paces = trainingPaces(vdot);
      expectContractedKeys(paces);

      for (const key of PACE_KEYS) {
        const value = paces[key];
        expect(Number.isFinite(value), `${key} must be finite`).toBe(true);
        expect(Number.isInteger(value), `${key} must be an integer`).toBe(true);
        expect(value, `${key} must be positive`).toBeGreaterThanOrEqual(1);
      }

      expect(paces.easySlow).toBeGreaterThan(paces.easyFast);
      expect(paces.easyFast).toBeGreaterThan(paces.marathon);
      expect(paces.marathon).toBeGreaterThan(paces.threshold);
      expect(paces.threshold).toBeGreaterThan(paces.interval);
      expect(paces.interval).toBeGreaterThan(paces.repetition);
    },
  );
});

describe('trainingPaces — monotonicity (AC-F03-5)', () => {
  it('VDOT 40 is strictly faster than VDOT 30 in all six fields', () => {
    const faster = trainingPaces(40);
    const slower = trainingPaces(30);

    for (const key of PACE_KEYS) {
      expect(faster[key], `${key}: VDOT 40 must beat VDOT 30`).toBeLessThan(slower[key]);
    }
  });
});

describe('trainingPaces — accepted boundaries', () => {
  it.each([15, 80])(
    'very low and high VDOTs (%s) still give six ordered positive integers',
    (vdot) => {
      const paces = trainingPaces(vdot);
      expectContractedKeys(paces);
      for (const key of PACE_KEYS) {
        expect(Number.isInteger(paces[key])).toBe(true);
        expect(paces[key]).toBeGreaterThanOrEqual(1);
      }
      expect(paces.easySlow).toBeGreaterThan(paces.easyFast);
      expect(paces.easyFast).toBeGreaterThan(paces.marathon);
      expect(paces.marathon).toBeGreaterThan(paces.threshold);
      expect(paces.threshold).toBeGreaterThan(paces.interval);
      expect(paces.interval).toBeGreaterThan(paces.repetition);
    },
  );

  it('rounds half-up: interval at VDOT 29.7 resolves to 355-356 s/km', () => {
    const interval = trainingPaces(29.7).interval;
    expect(interval).toBeGreaterThanOrEqual(355);
    expect(interval).toBeLessThanOrEqual(356);
  });
});

describe('trainingPaces — invalid input (AC-F03-6)', () => {
  it.each([
    [0, 'received 0'],
    [-1, 'received -1'],
    [Number.NaN, 'received NaN'],
    [Number.POSITIVE_INFINITY, 'received Infinity'],
    [Number.NEGATIVE_INFINITY, 'received -Infinity'],
  ])('throws RangeError naming vdot and %s for vdot %s', (vdot, receipt) => {
    const error = errorFrom(() => trainingPaces(vdot));
    expect(error).toBeInstanceOf(RangeError);
    expect(error).not.toBeInstanceOf(TypeError);
    expect(() => trainingPaces(vdot)).toThrow(/vdot/);
    expect(() => trainingPaces(vdot)).toThrow(receipt);
  });

  it('rejects non-numeric arguments (a cast in the test only) with RangeError', () => {
    for (const value of ['29.7', null, undefined, {}, [], true, 42n]) {
      const error = errorFrom(() => trainingPaces(value as unknown as number));
      expect(error).toBeInstanceOf(RangeError);
      expect(() => trainingPaces(value as unknown as number)).toThrow(/vdot/);
    }
  });

  it('rejects extreme finite VDOTs with RangeError rather than returning 0, NaN or Infinity', () => {
    for (const vdot of [Number.MAX_VALUE, 1e21]) {
      const error = errorFrom(() => trainingPaces(vdot));
      expect(error).toBeInstanceOf(RangeError);
      expect(() => trainingPaces(vdot)).toThrow(/vdot/);
      expect(() => trainingPaces(vdot)).toThrow(/received 0\b/);
    }
  });

  it('never throws anything other than RangeError', () => {
    const invalidInputs: readonly unknown[] = [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      '29.7',
      undefined,
    ];

    for (const vdot of invalidInputs) {
      const error = errorFrom(() => trainingPaces(vdot as number));
      expect(error).toBeInstanceOf(RangeError);
      expect(error).not.toBeInstanceOf(TypeError);
      expect(error).not.toBeUndefined();
    }
  });

  it('never returns NaN, Infinity, a non-integer or a non-positive pace on the grid', () => {
    for (const vdot of [15, 20, 29.7, 37.9, 50, 70, 80]) {
      const paces = trainingPaces(vdot);
      for (const key of PACE_KEYS) {
        const value = paces[key];
        expect(Number.isNaN(value)).toBe(false);
        expect(Number.isFinite(value)).toBe(true);
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe('trainingPaces — determinism and purity (AC-F03-7)', () => {
  it('has the contracted arity and returns the identical numbers for identical arguments', () => {
    expect(trainingPaces.length).toBe(1);
    const first = trainingPaces(29.7);
    for (let repeat = 0; repeat < 5; repeat += 1) {
      const again = trainingPaces(29.7);
      for (const key of PACE_KEYS) {
        expect(Object.is(again[key], first[key])).toBe(true);
      }
    }
  });

  it('does not carry state between calls (order independence)', () => {
    const forward = trainingPaces(29.7);
    const other = trainingPaces(37.9);
    const backward = trainingPaces(29.7);

    expect(backward).toEqual(forward);
    expect(other.easySlow).not.toBe(forward.easySlow);
  });

  it('returns a fresh object each call, so no caller can change the next result', () => {
    const first = trainingPaces(29.7);
    const before = first.easySlow;
    (first as { easySlow: number }).easySlow = 1;

    expect(trainingPaces(29.7).easySlow).toBe(before);
  });

  it('produces byte-identical paces for two runs across the Appendix rows and grid', () => {
    const runAll = (): TrainingPaces[] =>
      [15, 20, 29.7, 37.9, 50, 70].map((vdot) => trainingPaces(vdot));

    expect(runAll()).toEqual(runAll());
  });
});
