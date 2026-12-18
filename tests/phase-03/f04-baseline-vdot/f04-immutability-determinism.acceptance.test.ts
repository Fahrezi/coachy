/**
 * F04 QA acceptance — AC-F04-7 in-process immutability and determinism.
 *
 * The input array and every input result are deep-frozen (a mutation throws),
 * an unchanged snapshot is compared after every call, the output is a fresh
 * object that does not alias the input array, the chosen result is returned by
 * reference with verbatim values, two runs are identical (`Object.is` on the
 * VDOT), no partial `BaselineVdot`/`NaN`/`Infinity` is ever produced, corrupt
 * numbers propagate `vdotFromResult`'s `RangeError`, and — because a future
 * result is ignored entirely (REQ-F04-2 item 6) — a corrupt future result is
 * never read. The environment half (NODE_ENV × TZ) is
 * `f04-environment-matrix.test.mjs`; the purity scan is
 * `f04-source-scan.test.mjs`.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot } from '../../../packages/fitness/src/baseline';
import type { BaselineVdot, RunResultLike } from '../../../packages/fitness/src/baseline';
import { smoothVdot } from '../../../packages/fitness/src/baseline';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

const NOW = '2026-12-17';

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value as Record<string, unknown>)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }

  return value;
}

function fixture(): RunResultLike[] {
  return deepFreeze([
    { distance_m: 21_097.5, time_s: 8542, date: '2026-11-01', allOut: true },
    { distance_m: 5000, time_s: 1200, date: '2026-11-15', allOut: false },
    { distance_m: 10_000, time_s: 4200, date: '2026-12-01', allOut: true },
    { distance_m: 42_195, time_s: 14_400, date: '2026-12-10', allOut: false },
  ]);
}

function errorOf(action: () => unknown): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F04-7 — the input is never mutated (deep-frozen fixture)', () => {
  it('returns the winner with the input and every result unchanged', () => {
    const results = fixture();
    const snapshot = JSON.stringify(results);
    const selected = selectBaselineVdot(results, NOW) as BaselineVdot;

    expect(selected).not.toBeNull();
    expect(JSON.stringify(results)).toBe(snapshot);
    expect(selected.result).toBe(results[0]);
    expect(selected.result.distance_m).toBe(21_097.5);
    expect(selected.result.time_s).toBe(8542);
    expect(selected.result.date).toBe('2026-11-01');
    expect(selected.result.allOut).toBe(true);
    expect(Object.isFrozen(results)).toBe(true);
    expect(Object.isFrozen(results[0])).toBe(true);
  });

  it('does not append, sort, splice or replace entries when reading', () => {
    const results = fixture();
    const snapshot = results.map((entry) => ({ ...entry }));

    selectBaselineVdot(results, NOW);

    expect(results).toHaveLength(snapshot.length);
    results.forEach((entry, index) => {
      expect(entry).toBe(results[index]);
      expect({ ...entry }).toEqual(snapshot[index]);
    });
  });

  it('a mutation attempt on the frozen input still throws (fixture is really frozen)', () => {
    const results = fixture();

    expect(() => {
      (results[0] as { date: string }).date = '2026-12-17';
    }).toThrow(TypeError);
    expect(results[0].date).toBe('2026-11-01');
  });
});

describe('AC-F04-7 — output shape, aliasing and determinism', () => {
  it('returns a fresh object with exactly the three contracted keys', () => {
    const results = fixture();
    const first = selectBaselineVdot(results, NOW) as BaselineVdot;
    const second = selectBaselineVdot(results, NOW) as BaselineVdot;

    expect(Object.keys(first).sort()).toEqual(['confidence', 'result', 'vdot']);
    expect(first).not.toBe(second);
    expect(first.result).toBe(second.result);
    expect(Array.isArray(first)).toBe(false);
    expect(first).not.toBe(results);
  });

  it('two runs are identical (Object.is on the VDOT) and call order is irrelevant', () => {
    const forward = fixture();
    const backward = [...fixture()].reverse();

    const first = selectBaselineVdot(forward, NOW) as BaselineVdot;
    const second = selectBaselineVdot(forward, NOW) as BaselineVdot;
    const reversed = selectBaselineVdot(backward, NOW) as BaselineVdot;

    expect(Object.is(first.vdot, second.vdot)).toBe(true);
    expect(first.confidence).toBe(second.confidence);
    expect(first.vdot).toBe(vdotFromResult(21_097.5, 8542));

    // Reversing the array changes the index order but not the measured winner
    // (the highest VDOT is unique in this fixture).
    expect(reversed.result.distance_m).toBe(first.result.distance_m);
    expect(reversed.vdot).toBe(first.vdot);
  });

  it('the stale fallback is deterministic across repeated calls', () => {
    const results = deepFreeze([
      { distance_m: 21_097.5, time_s: 8542, date: '2026-08-23', allOut: true },
      { distance_m: 10_000, time_s: 4200, date: '2026-08-30', allOut: false },
    ]);

    const first = selectBaselineVdot(results, NOW) as BaselineVdot;
    const second = selectBaselineVdot(results, NOW) as BaselineVdot;

    expect(first.confidence).toBe('stale');
    expect(Object.is(first.vdot, second.vdot)).toBe(true);
    expect(first.result).toBe(results[1]);
  });

  it('never produces a partially-filled BaselineVdot, NaN or Infinity for valid fixtures', () => {
    const fixtures: ReadonlyArray<RunResultLike[]> = [
      [],
      [{ distance_m: 5000, time_s: 1500, date: '2027-01-01', allOut: true }],
      [
        { distance_m: 200_000, time_s: 604_800, date: NOW, allOut: true },
        { distance_m: 1, time_s: 1, date: NOW, allOut: false },
      ],
      fixture(),
    ];

    for (const results of fixtures) {
      const selected = selectBaselineVdot(deepFreeze(results), NOW);
      if (selected === null) {
        continue;
      }

      expect(Object.keys(selected).sort()).toEqual(['confidence', 'result', 'vdot']);
      expect(Number.isFinite(selected.vdot)).toBe(true);
      expect(['measured', 'stale']).toContain(selected.confidence);
      expect(selected.result).toBeDefined();
    }
  });
});

describe('AC-F04-7 — fail-closed number handling and the future-date rule', () => {
  it('propagates vdotFromResult RangeError for corrupt numbers in a dated result', () => {
    for (const corrupt of [
      { distance_m: Number.NaN, time_s: 1500 },
      { distance_m: 5000, time_s: Number.NaN },
      { distance_m: 0, time_s: 1500 },
      { distance_m: 5000, time_s: 0 },
      { distance_m: 200_001, time_s: 1500 },
      { distance_m: 5000, time_s: 604_801 },
    ]) {
      const error = errorOf(() =>
        selectBaselineVdot([{ ...corrupt, date: '2026-12-01', allOut: true }], NOW),
      );

      expect(error, JSON.stringify(corrupt)).toBeInstanceOf(RangeError);
    }
  });

  it('does not read the numbers of a future-dated result (ignored entirely)', () => {
    const futureCorrupt = [
      { distance_m: Number.NaN, time_s: Number.NaN, date: '2026-12-18', allOut: true },
    ];

    expect(() => selectBaselineVdot(futureCorrupt, NOW)).not.toThrow();
    expect(selectBaselineVdot(futureCorrupt, NOW)).toBeNull();

    const olderValid = [
      { distance_m: 21_097.5, time_s: 8542, date: '2026-11-01', allOut: true },
      ...futureCorrupt,
    ];

    expect(() => selectBaselineVdot(olderValid, NOW)).not.toThrow();
    expect(selectBaselineVdot(olderValid, NOW)?.confidence).toBe('measured');
  });

  it('validates the dates of future results before ignoring their numbers', () => {
    const error = errorOf(() =>
      selectBaselineVdot(
        [{ distance_m: 5000, time_s: 1500, date: '2027-02-30', allOut: true }],
        NOW,
      ),
    );

    expect(error).toBeInstanceOf(RangeError);
    expect((error as RangeError).message).toContain('2027-02-30');
  });

  it('smoothVdot is deterministic and never mutates its scalar inputs', () => {
    const oldVdot = 30;
    const measuredVdot = 33;

    expect(smoothVdot(oldVdot, measuredVdot, false)).toBe(smoothVdot(oldVdot, measuredVdot, false));
    expect(oldVdot).toBe(30);
    expect(measuredVdot).toBe(33);
  });
});
