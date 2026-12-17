import { describe, expect, it } from 'vitest';

import {
  selectBaselineVdot,
  smoothVdot,
  type BaselineConfidence,
  type BaselineVdot,
  type RunResultLike,
} from './baseline';
import { FITNESS_CONFIG } from './config';
import * as barrel from './index';
import { vdotFromResult } from './vdot';

/** Appendix A/C tolerance for a VDOT value (`COACH_APP_BUILD_PLAN_V2.md` Appendix C). */
const VDOT_TOLERANCE = 0.05;

/** The phase's reference "today" (Appendix A: the plan is written on 2026-12-17). */
const NOW = '2026-12-17';

/** The two contracted confidence values (REQ-F04-1); nothing else may be reported. */
const CONFIDENCES: readonly BaselineConfidence[] = ['measured', 'stale'];

/** A neutral in-window all-out result; every test overrides what it cares about. */
function result(overrides: Partial<RunResultLike> = {}): RunResultLike {
  return { distance_m: 5000, time_s: 1500, date: '2026-12-01', allOut: true, ...overrides };
}

/** Narrows away `null` so a fixture assertion cannot pass vacuously. */
function requireBaseline(baseline: BaselineVdot | null): BaselineVdot {
  if (baseline === null) {
    throw new Error('Expected a baseline VDOT, received null');
  }
  return baseline;
}

/** Captures whatever a call throws, so a test can assert the class *and* the message. */
function errorFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

/** Deep-freezes the fixture so that a mutation of the input throws in strict mode. */
function deepFrozen(results: readonly RunResultLike[]): readonly RunResultLike[] {
  for (const entry of results) {
    Object.freeze(entry);
  }
  return Object.freeze(results);
}

describe('selectBaselineVdot — Appendix A owner scenario (AC-F04-1)', () => {
  const ownerResult: RunResultLike = {
    distance_m: 21_097.5,
    time_s: 8542,
    date: '2026-08-23',
    allOut: true,
  };

  it('marks the single August half marathon stale at VDOT 29.72', () => {
    const baseline = requireBaseline(selectBaselineVdot([ownerResult], NOW));

    expect(baseline.confidence).toBe('stale');
    expect(Math.abs(baseline.vdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
  });

  it('returns the chosen result object itself, values verbatim', () => {
    const baseline = requireBaseline(selectBaselineVdot([ownerResult], NOW));

    expect(baseline.result).toBe(ownerResult);
    expect(baseline.result).toEqual({
      distance_m: 21_097.5,
      time_s: 8542,
      date: '2026-08-23',
      allOut: true,
    });
  });

  it('returns the VDOT unrounded, exactly as vdotFromResult measures it', () => {
    const baseline = requireBaseline(selectBaselineVdot([ownerResult], NOW));

    expect(baseline.vdot).toBe(vdotFromResult(21_097.5, 8542));
    expect(baseline.vdot).toBeGreaterThan(29.72);
  });

  it('fills exactly the three contracted fields', () => {
    const baseline = requireBaseline(selectBaselineVdot([ownerResult], NOW));

    expect(Object.keys(baseline).sort()).toEqual(['confidence', 'result', 'vdot']);
    expect(CONFIDENCES).toContain(baseline.confidence);
  });
});

describe('selectBaselineVdot — the inclusive 8-week window (AC-F04-2)', () => {
  it('treats a result dated exactly 56 days before now as a candidate', () => {
    const baseline = requireBaseline(selectBaselineVdot([result({ date: '2026-10-22' })], NOW));

    expect(baseline.confidence).toBe('measured');
  });

  it('treats a result dated 57 days before now as outside the window', () => {
    const baseline = requireBaseline(selectBaselineVdot([result({ date: '2026-10-21' })], NOW));

    expect(baseline.confidence).toBe('stale');
    expect(baseline.result).toEqual(result({ date: '2026-10-21' }));
  });

  it('lets an in-window slower all-out result beat a faster but stale one', () => {
    const stale = result({ distance_m: 5000, time_s: 1400, date: '2026-10-21', allOut: true });
    const fresh = result({ distance_m: 5000, time_s: 1600, date: '2026-10-22', allOut: true });

    // The fixture is meaningful only if the excluded result really has the higher VDOT.
    expect(vdotFromResult(5000, 1400)).toBeGreaterThan(vdotFromResult(5000, 1600));

    const baseline = requireBaseline(selectBaselineVdot([stale, fresh], NOW));

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(fresh);
    expect(baseline.vdot).toBe(vdotFromResult(5000, 1600));
  });

  it('accepts a result dated exactly now (the window is inclusive at both ends)', () => {
    const today = result({ date: NOW });
    const baseline = requireBaseline(selectBaselineVdot([today], NOW));

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(today);
  });

  it('keeps the window correct across a leap day (2024-01-05 in, 2024-01-04 out)', () => {
    const inside = requireBaseline(
      selectBaselineVdot([result({ date: '2024-01-05' })], '2024-03-01'),
    );
    const outside = requireBaseline(
      selectBaselineVdot([result({ date: '2024-01-04' })], '2024-03-01'),
    );

    expect(inside.confidence).toBe('measured');
    expect(outside.confidence).toBe('stale');
  });

  it('keeps the window correct across a year boundary (2026-11-15 in, 2026-11-14 out)', () => {
    const inside = requireBaseline(
      selectBaselineVdot([result({ date: '2026-11-15' })], '2027-01-10'),
    );
    const outside = requireBaseline(
      selectBaselineVdot([result({ date: '2026-11-14' })], '2027-01-10'),
    );

    expect(inside.confidence).toBe('measured');
    expect(outside.confidence).toBe('stale');
  });
});

describe('selectBaselineVdot — the highest VDOT wins among candidates (AC-F04-2)', () => {
  it('prefers the highest-VDOT candidate over a faster non-all-out and a later slower result', () => {
    const fasterNonAllOut = result({
      distance_m: 5000,
      time_s: 1300,
      date: '2026-12-12',
      allOut: false,
    });
    const selected = result({ distance_m: 10_000, time_s: 3000, date: '2026-11-20', allOut: true });
    const laterSlower = result({
      distance_m: 5000,
      time_s: 1700,
      date: '2026-12-14',
      allOut: true,
    });

    // Anti-vacuity: the non-all-out result is the fastest and the selected one is not the latest.
    expect(vdotFromResult(5000, 1300)).toBeGreaterThan(vdotFromResult(10_000, 3000));
    expect(vdotFromResult(10_000, 3000)).toBeGreaterThan(vdotFromResult(5000, 1700));
    expect(selected.date < laterSlower.date).toBe(true);

    const baseline = requireBaseline(
      selectBaselineVdot([fasterNonAllOut, selected, laterSlower], NOW),
    );

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(selected);
    expect(baseline.vdot).toBe(vdotFromResult(10_000, 3000));
  });

  it('never measures a non-all-out result while an in-window all-out result exists', () => {
    const fasterNonAllOut: RunResultLike = {
      distance_m: 5000,
      time_s: 1400,
      date: '2026-12-12',
      allOut: false,
    };
    const slowerAllOut = result({ distance_m: 5000, time_s: 1600, date: '2026-11-01' });

    // Anti-vacuity: the excluded result really is the faster (higher-VDOT) one.
    expect(vdotFromResult(5000, 1400)).toBeGreaterThan(vdotFromResult(5000, 1600));

    const baseline = requireBaseline(selectBaselineVdot([fasterNonAllOut, slowerAllOut], NOW));

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(slowerAllOut);
  });

  it('prefers the later date when two candidates have exactly the same VDOT', () => {
    const earlier = result({ date: '2026-11-20' });
    const later = result({ date: '2026-12-10' });

    const baseline = requireBaseline(selectBaselineVdot([earlier, later], NOW));

    expect(baseline.vdot).toBe(vdotFromResult(5000, 1500));
    expect(baseline.result).toBe(later);
  });

  it('prefers the earlier array index when both VDOT and date are equal', () => {
    const first = result({ date: '2026-12-10' });
    const second = { ...first };

    const baseline = requireBaseline(selectBaselineVdot([first, second], NOW));

    expect(baseline.result).toBe(first);
  });

  it('picks the highest VDOT out of fifty candidates', () => {
    const many: readonly RunResultLike[] = Array.from({ length: 50 }, (_unused, index) =>
      result({
        distance_m: 5000,
        time_s: index === 0 ? 1400 : 1500 + index * 5,
        date: index === 0 ? '2026-10-25' : '2026-12-01',
      }),
    );

    const baseline = requireBaseline(selectBaselineVdot(many, NOW));

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(many[0]);
    expect(baseline.vdot).toBe(vdotFromResult(5000, 1400));
  });
});

describe('selectBaselineVdot — the stale fallback (AC-F04-3)', () => {
  it('takes the most recent result of any kind, even a slower non-all-out one', () => {
    const olderAllOut = result({ distance_m: 5000, time_s: 1400, date: '2026-10-01' });
    const newestNonAllOut = result({
      distance_m: 5000,
      time_s: 1700,
      date: '2026-12-10',
      allOut: false,
    });

    // Anti-vacuity: the ignored result is both older and faster than the chosen one.
    expect(vdotFromResult(5000, 1400)).toBeGreaterThan(vdotFromResult(5000, 1700));

    const baseline = requireBaseline(selectBaselineVdot([olderAllOut, newestNonAllOut], NOW));

    expect(baseline.confidence).toBe('stale');
    expect(baseline.result).toBe(newestNonAllOut);
    expect(baseline.vdot).toBe(vdotFromResult(5000, 1700));
  });

  it('prefers the higher VDOT when the fallback date is equal', () => {
    const slower = result({ distance_m: 5000, time_s: 1600, date: '2026-12-10', allOut: false });
    const faster = result({ distance_m: 5000, time_s: 1500, date: '2026-12-10', allOut: false });

    const baseline = requireBaseline(selectBaselineVdot([slower, faster], NOW));

    expect(baseline.confidence).toBe('stale');
    expect(baseline.result).toBe(faster);
  });

  it('prefers the earlier index when date and VDOT are both equal', () => {
    const first = result({ date: '2026-12-10', allOut: false });
    const second = { ...first };

    const baseline = requireBaseline(selectBaselineVdot([first, second], NOW));

    expect(baseline.result).toBe(first);
  });

  it('returns null for an empty input', () => {
    expect(selectBaselineVdot([], NOW)).toBeNull();
  });
});

describe('selectBaselineVdot — future-dated results are ignored (AC-F04-4)', () => {
  it('lets an older valid all-out candidate win over a future-dated fast result', () => {
    const valid = result({ distance_m: 5000, time_s: 1500, date: '2026-12-01', allOut: true });
    const future = result({ distance_m: 5000, time_s: 1200, date: '2027-01-05', allOut: true });

    expect(vdotFromResult(5000, 1200)).toBeGreaterThan(vdotFromResult(5000, 1500));

    const baseline = requireBaseline(selectBaselineVdot([valid, future], NOW));

    expect(baseline.confidence).toBe('measured');
    expect(baseline.result).toBe(valid);
  });

  it('returns null when every result is dated after now (never a stale fallback)', () => {
    expect(selectBaselineVdot([result({ date: '2026-12-18' })], NOW)).toBeNull();
    expect(selectBaselineVdot([result({ date: '2030-01-01', allOut: false })], NOW)).toBeNull();
  });

  it('ignores a result dated exactly one day after now', () => {
    const today = result({ date: NOW });
    const tomorrow = result({ distance_m: 5000, time_s: 1200, date: '2026-12-18' });

    const baseline = requireBaseline(selectBaselineVdot([today, tomorrow], NOW));

    expect(baseline.result).toBe(today);
    expect(baseline.vdot).toBe(vdotFromResult(5000, 1500));
  });
});

describe('selectBaselineVdot — local calendar date validation (AC-F04-5)', () => {
  it.each([
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '2026-8-23',
    '2026-08-23T00:00:00Z',
    'not-a-date',
  ])('rejects now %j with a RangeError that names it', (value) => {
    const error = errorFrom(() => selectBaselineVdot([], value));

    expect(error).toBeInstanceOf(RangeError);
    expect((error as Error).message).toContain('YYYY-MM-DD');
    expect((error as Error).message).toContain(value);
  });

  it.each([
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '2026-8-23',
    '2026-08-23T00:00:00Z',
    'not-a-date',
  ])('rejects the result date %j with a RangeError that names it', (value) => {
    const error = errorFrom(() => selectBaselineVdot([result({ date: value })], NOW));

    expect(error).toBeInstanceOf(RangeError);
    expect((error as Error).message).toContain('YYYY-MM-DD');
    expect((error as Error).message).toContain(value);
  });

  it.each(['', '0000-01-01', '2026-04-31', '2026-12-32', '2026-00-00'])(
    'rejects the out-of-calendar value %j',
    (value) => {
      const error = errorFrom(() => selectBaselineVdot([result({ date: value })], NOW));

      expect(error).toBeInstanceOf(RangeError);
      expect((error as Error).message).toContain('YYYY-MM-DD');
    },
  );

  it('rejects an invalid now even when the result list is empty', () => {
    expect(() => selectBaselineVdot([], '2026-02-30')).toThrow(RangeError);
  });

  it('does not roll 2026-02-30 over into March 2', () => {
    // If it rolled over, '2026-02-30' would become 2026-03-02 — three days before `now` and
    // therefore a measured candidate instead of an error.
    expect(() => selectBaselineVdot([result({ date: '2026-02-30' })], '2026-03-05')).toThrow(
      RangeError,
    );
    expect(() => selectBaselineVdot([result({ date: '2026-03-02' })], '2026-03-05')).not.toThrow();
  });

  it.each(['2024-02-29', '2026-02-28'])('accepts the real calendar date %j', (value) => {
    const baseline = selectBaselineVdot([result({ date: value })], NOW);

    expect(baseline).not.toBeNull();
  });

  it('accepts a leap day as now and measures a same-day result', () => {
    const baseline = requireBaseline(
      selectBaselineVdot([result({ date: '2024-02-29' })], '2024-02-29'),
    );

    expect(baseline.confidence).toBe('measured');
  });

  it('keeps the year bound at 1-9999', () => {
    const lastDay = requireBaseline(
      selectBaselineVdot([result({ date: '9999-12-31' })], '9999-12-31'),
    );

    expect(lastDay.confidence).toBe('measured');
    expect(() => selectBaselineVdot([result({ date: '0000-12-31' })], NOW)).toThrow(RangeError);
  });
});

describe('smoothVdot — smoothing and race replacement (AC-F04-6)', () => {
  it('blends 30 and 33 into 30.9 with the configured weights', () => {
    expect(smoothVdot(30, 33, false)).toBeCloseTo(30.9, 12);
    expect(smoothVdot(30, 33, false)).toBeCloseTo(
      FITNESS_CONFIG.smoothingOldWeight * 30 + FITNESS_CONFIG.smoothingMeasuredWeight * 33,
      15,
    );
  });

  it('replaces the value exactly after a race or a time trial', () => {
    expect(smoothVdot(30, 33, true)).toBe(33);
    expect(smoothVdot(29.72, 33.5, true)).toBe(33.5);
    expect(smoothVdot(40, 30, true)).toBe(30);
  });

  it('returns the old value unchanged when the measurement is the same', () => {
    expect(smoothVdot(30, 30, false)).toBe(30);
  });

  it('leaves the result unrounded and inside the two inputs', () => {
    const smoothed = smoothVdot(29.72, 33.19, false);

    expect(smoothed).toBeGreaterThan(29.72);
    expect(smoothed).toBeLessThan(33.19);
    expect(Number.isInteger(smoothed)).toBe(false);
  });

  it.each([
    [Number.NaN, 33],
    [Number.POSITIVE_INFINITY, 33],
    [Number.NEGATIVE_INFINITY, 33],
    [0, 33],
    [-1, 33],
    [30, Number.NaN],
    [30, Number.POSITIVE_INFINITY],
    [30, Number.NEGATIVE_INFINITY],
    [30, 0],
    [30, -1],
  ])('throws RangeError for (%s, %s)', (oldVdot, measuredVdot) => {
    expect(() => smoothVdot(oldVdot, measuredVdot, false)).toThrow(RangeError);
    expect(() => smoothVdot(oldVdot, measuredVdot, true)).toThrow(RangeError);
  });

  it('names the offending argument and its value', () => {
    expect(() => smoothVdot(Number.NaN, 33, false)).toThrow(/oldVdot/);
    expect(() => smoothVdot(0, 33, false)).toThrow(/oldVdot/);
    expect(() => smoothVdot(-1, 33, false)).toThrow(/received -1\b/);
    expect(() => smoothVdot(30, Number.NaN, false)).toThrow(/measuredVdot/);
    expect(() => smoothVdot(30, 0, false)).toThrow(/measuredVdot/);
  });

  it('rejects non-number arguments (a cast in the test only) with RangeError', () => {
    for (const value of ['30', null, undefined, {}, [], true, 30n]) {
      expect(() => smoothVdot(value as unknown as number, 33, false)).toThrow(RangeError);
      expect(() => smoothVdot(30, value as unknown as number, false)).toThrow(RangeError);
    }
  });

  it('has the contracted arity', () => {
    expect(smoothVdot.length).toBe(3);
    expect(selectBaselineVdot.length).toBe(2);
  });
});

describe('selectBaselineVdot / smoothVdot — immutability, determinism, failure modes (AC-F04-7)', () => {
  it('never mutates a deep-frozen input and returns a chosen result by reference', () => {
    const results = deepFrozen([
      result({ date: '2026-12-10', allOut: true }),
      result({ distance_m: 10_000, time_s: 3000, date: '2026-11-20', allOut: true }),
    ]);
    const snapshot = results.map((entry) => ({ ...entry }));

    const baseline = requireBaseline(selectBaselineVdot(results, NOW));

    expect(results).toEqual(snapshot);
    expect(results).toHaveLength(2);
    expect(baseline.result).toBe(results[1]);
    expect(baseline.vdot).toBe(vdotFromResult(10_000, 3000));
  });

  it('does not alias the input array and returns a fresh object per call', () => {
    const results = deepFrozen([result({ date: '2026-12-10' })]);

    const first = requireBaseline(selectBaselineVdot(results, NOW));
    const second = requireBaseline(selectBaselineVdot(results, NOW));

    expect(Array.isArray(first)).toBe(false);
    expect(first.result).toBe(results[0]);
    expect(first).not.toBe(second);
    expect(first).toEqual(second);
    expect(Object.is(first.vdot, second.vdot)).toBe(true);
  });

  it('is deterministic over repeated calls', () => {
    const results: readonly RunResultLike[] = [
      result({ date: '2026-10-01' }),
      result({ distance_m: 42_195, time_s: 14_400, date: '2026-11-01', allOut: true }),
      result({ distance_m: 10_000, time_s: 3000, date: '2026-12-05', allOut: false }),
    ];

    const runs = Array.from({ length: 5 }, () => selectBaselineVdot(results, NOW));

    for (const run of runs) {
      expect(run).toEqual(runs[0]);
    }
  });

  it('never yields a partially filled estimate, NaN or Infinity', () => {
    const fixtures: ReadonlyArray<readonly RunResultLike[]> = [
      [],
      [result({ date: '2026-12-10' })],
      [result({ date: '2026-12-18' })],
      [result({ date: '2026-10-22' }), result({ distance_m: 400, time_s: 60, date: NOW })],
      [result({ distance_m: 200_000, time_s: 604_800, date: '2026-11-01', allOut: false })],
    ];

    for (const fixture of fixtures) {
      const baseline = selectBaselineVdot(fixture, NOW);
      if (baseline === null) {
        continue;
      }
      expect(Object.keys(baseline).sort()).toEqual(['confidence', 'result', 'vdot']);
      expect(Number.isFinite(baseline.vdot)).toBe(true);
      expect(Number.isNaN(baseline.vdot)).toBe(false);
      expect(CONFIDENCES).toContain(baseline.confidence);
      expect(baseline.result).toBeDefined();
    }
  });

  it('propagates the vdotFromResult RangeError for a corrupt result', () => {
    expect(() => selectBaselineVdot([result({ distance_m: Number.NaN })], NOW)).toThrow(RangeError);
    expect(() => selectBaselineVdot([result({ time_s: -1 })], NOW)).toThrow(RangeError);
  });
});

describe('the package barrel exposes the baseline contracts (REQ-F04-6)', () => {
  it('re-exports both functions by identity', () => {
    expect(barrel.selectBaselineVdot).toBe(selectBaselineVdot);
    expect(barrel.smoothVdot).toBe(smoothVdot);
  });

  it('serves the Appendix A owner scenario and the smoothing rule through the barrel', () => {
    const baseline = requireBaseline(
      barrel.selectBaselineVdot(
        [{ distance_m: 21_097.5, time_s: 8542, date: '2026-08-23', allOut: true }],
        NOW,
      ),
    );

    expect(baseline.confidence).toBe('stale');
    expect(Math.abs(baseline.vdot - 29.72)).toBeLessThanOrEqual(VDOT_TOLERANCE);
    expect(barrel.smoothVdot(baseline.vdot, 33, false)).toBeCloseTo(
      FITNESS_CONFIG.smoothingOldWeight * baseline.vdot +
        FITNESS_CONFIG.smoothingMeasuredWeight * 33,
      12,
    );
  });
});
