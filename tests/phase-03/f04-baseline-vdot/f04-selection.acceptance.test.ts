/**
 * F04 QA acceptance — AC-F04-1 … AC-F04-4: `selectBaselineVdot(results, now)`.
 *
 * Derived from the feature card and DR-38 items 3/5 before reading the
 * implementation. Expected values come from the card's fixed dates, Appendix A
 * and an independent §3.2 oracle (`f04-oracle.ts`), never from the
 * implementation's output.
 *
 * Covers: Appendix A owner scenario (`stale`), the inclusive 56-day window and
 * the 57-day exclusion, highest-VDOT-among-all-out selection, all three
 * measured tie-breaks, the most-recent-any-result `stale` fallback and its two
 * tie-breaks, `null` on empty input, future-dated results ignored in both
 * directions (`measured` candidate / `null`), the exact-`now` and `now + 1`
 * edges, fifty results, leap-day and year-boundary window edges.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot } from '../../../packages/fitness/src/baseline';
import type { RunResultLike } from '../../../packages/fitness/src/baseline';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';
import { referenceSelect, referenceVdot, VDOT_TOLERANCE, WINDOW_DAYS } from './f04-oracle';

const result = (
  distance_m: number,
  time_s: number,
  date: string,
  allOut: boolean,
): RunResultLike => ({ distance_m, time_s, date, allOut });

/** Asserts the selection is exactly the oracle's choice, unrounded and by reference. */
function expectSelection(
  results: readonly RunResultLike[],
  now: string,
): NonNullable<ReturnType<typeof selectBaselineVdot>> {
  const expected = referenceSelect(results, now);
  const selected = selectBaselineVdot(results, now);

  expect(expected, 'the oracle must produce a selection for this fixture').not.toBeNull();
  expect(selected, 'selectBaselineVdot must return a selection').not.toBeNull();

  const winner = selected as NonNullable<typeof selected>;
  const oracle = expected as NonNullable<typeof expected>;

  expect(winner.confidence).toBe(oracle.confidence);
  expect(winner.result, 'the chosen result must be the same object (verbatim values)').toBe(
    results[oracle.index],
  );
  expect(winner.vdot).toBe(vdotFromResult(winner.result.distance_m, winner.result.time_s));
  expect(winner.vdot).toBeCloseTo(oracle.vdot, 10);
  expect(Object.keys(winner).sort()).toEqual(['confidence', 'result', 'vdot']);

  return winner;
}

describe('AC-F04-1 — Appendix A owner scenario falls back to stale', () => {
  const owner = [result(21_097.5, 8542, '2026-08-23', true)];

  it('returns the same result, confidence stale and VDOT 29.72 ± 0.05', () => {
    const selected = selectBaselineVdot(owner, '2026-12-17');

    expect(selected).not.toBeNull();
    expect(selected?.confidence).toBe('stale');
    expect(selected?.result).toBe(owner[0]);
    expect(selected?.vdot).toBeCloseTo(29.72, 2);
    expect(Math.abs((selected as NonNullable<typeof selected>).vdot - 29.72)).toBeLessThanOrEqual(
      VDOT_TOLERANCE,
    );
    expect(selected?.vdot).toBe(vdotFromResult(21_097.5, 8542));
  });

  it('is the card vector, not a rounded or copied value', () => {
    const selected = selectBaselineVdot(owner, '2026-12-17');

    expect(selected?.vdot).not.toBe(29.72);
    expect(selected?.result.distance_m).toBe(21_097.5);
    expect(selected?.result.time_s).toBe(8542);
    expect(selected?.result.date).toBe('2026-08-23');
    expect(selected?.result.allOut).toBe(true);
  });
});

describe('AC-F04-2 — the all-out window is inclusive and 8 weeks long', () => {
  it('treats exactly 56 days before now as a candidate (measured)', () => {
    const selected = expectSelection([result(21_097.5, 8542, '2026-10-22', true)], '2026-12-17');

    expect(selected.confidence).toBe('measured');
  });

  it('excludes exactly 57 days before now from the measured candidates', () => {
    const results = [
      result(21_097.5, 8542, '2026-10-21', true),
      result(42_195, 14_400, '2026-12-01', true),
    ];
    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(results[1]);
  });

  it('uses the champion-of-window rule and never returns a 57-day-old result as measured', () => {
    // A faster out-of-window result must not shadow the in-window candidate.
    const outOfWindow = result(5000, 1500, '2026-10-21', true);
    const inWindow = result(21_097.5, 8542, '2026-10-22', true);

    expect(referenceVdot(outOfWindow.distance_m, outOfWindow.time_s)).toBeGreaterThan(
      referenceVdot(inWindow.distance_m, inWindow.time_s),
    );

    const selected = expectSelection([outOfWindow, inWindow], '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(inWindow);
  });

  it('accepts a result dated exactly now', () => {
    const results = [result(5000, 1500, '2026-12-17', true)];
    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(results[0]);
  });

  it('uses the configured 56-day window (baselineWindowWeeks 8 × 7 days)', () => {
    expect(WINDOW_DAYS).toBe(56);
  });

  it('keeps the inclusive window across a leap day (2024-02-29)', () => {
    const inside = [result(5000, 1500, '2024-01-05', true)];
    const outside = [result(5000, 1500, '2024-01-04', true)];

    expect(expectSelection(inside, '2024-03-01').confidence).toBe('measured');
    // No candidate → the 57-day-old result is the stale fallback, never measured.
    const fallback = expectSelection(outside, '2024-03-01');
    expect(fallback.confidence).toBe('stale');
  });

  it('keeps the inclusive window across a year boundary', () => {
    const inside = [result(5000, 1500, '2026-11-15', true)];
    const outside = [result(5000, 1500, '2026-11-14', true)];

    expect(expectSelection(inside, '2027-01-10').confidence).toBe('measured');
    expect(expectSelection(outside, '2027-01-10').confidence).toBe('stale');
  });
});

describe('AC-F04-2 — the highest VDOT among in-window all-out results wins', () => {
  const nonAllOutFaster = result(5000, 1200, '2026-11-15', false);
  const laterSlowerAllOut = result(10_000, 4200, '2026-12-01', true);
  const olderFasterAllOut = result(21_097.5, 8542, '2026-11-01', true);

  it('picks the highest-VDOT all-out result even with a faster non-all-out and a later slower result', () => {
    const results = [nonAllOutFaster, laterSlowerAllOut, olderFasterAllOut];

    // Anti-vacuity: the excluded non-all-out result really is the fastest.
    expect(referenceVdot(nonAllOutFaster.distance_m, nonAllOutFaster.time_s)).toBeGreaterThan(
      referenceVdot(olderFasterAllOut.distance_m, olderFasterAllOut.time_s),
    );
    expect(referenceVdot(laterSlowerAllOut.distance_m, laterSlowerAllOut.time_s)).toBeLessThan(
      referenceVdot(olderFasterAllOut.distance_m, olderFasterAllOut.time_s),
    );

    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(olderFasterAllOut);
  });

  it('never lets an in-window non-all-out result beat an in-window all-out result', () => {
    const results = [nonAllOutFaster, laterSlowerAllOut];
    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(laterSlowerAllOut);
    expect(selected.result.allOut).toBe(true);
  });

  it('prefers the later date on an exact VDOT tie', () => {
    const earlier = result(21_097.5, 8542, '2026-11-01', true);
    const later = result(21_097.5, 8542, '2026-12-01', true);

    expect(referenceVdot(earlier.distance_m, earlier.time_s)).toBe(
      referenceVdot(later.distance_m, later.time_s),
    );

    const selected = expectSelection([earlier, later], '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(later);
  });

  it('prefers the earlier array index when both VDOT and date tie', () => {
    const first = result(21_097.5, 8542, '2026-12-01', true);
    const second = result(21_097.5, 8542, '2026-12-01', true);

    const selected = expectSelection([first, second], '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(first);
  });

  it('scales to fifty candidates and still picks the highest VDOT', () => {
    const results: RunResultLike[] = [];
    for (let index = 0; index < 49; index += 1) {
      results.push(result(10_000, 3600 + index, '2026-11-01', true));
    }
    const champion = result(5000, 1200, '2026-11-02', true);
    results.push(champion);

    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(champion);
  });
});

describe('AC-F04-3 — stale fallback takes the most recent result of any kind', () => {
  it('chooses the newest slower non-all-out result and marks it stale', () => {
    const excludedAllOut = result(21_097.5, 8542, '2026-10-01', true); // 77 days old
    const newestNonAllOut = result(10_000, 4200, '2026-12-10', false);

    expect(referenceVdot(newestNonAllOut.distance_m, newestNonAllOut.time_s)).toBeLessThan(
      referenceVdot(excludedAllOut.distance_m, excludedAllOut.time_s),
    );

    const selected = expectSelection([excludedAllOut, newestNonAllOut], '2026-12-17');

    expect(selected.confidence).toBe('stale');
    expect(selected.result).toBe(newestNonAllOut);
  });

  it('prefers the higher VDOT on an equal-date fallback tie', () => {
    const slower = result(10_000, 4200, '2026-12-10', false);
    const faster = result(5000, 1500, '2026-12-10', false);

    expect(referenceVdot(faster.distance_m, faster.time_s)).toBeGreaterThan(
      referenceVdot(slower.distance_m, slower.time_s),
    );

    const selected = expectSelection([slower, faster], '2026-12-17');

    expect(selected.confidence).toBe('stale');
    expect(selected.result).toBe(faster);
  });

  it('prefers the earlier array index when the fallback date and VDOT both tie', () => {
    const first = result(5000, 1500, '2026-12-10', false);
    const second = result(5000, 1500, '2026-12-10', false);

    const selected = expectSelection([first, second], '2026-12-17');

    expect(selected.confidence).toBe('stale');
    expect(selected.result).toBe(first);
  });

  it('returns null for an empty result list', () => {
    expect(selectBaselineVdot([], '2026-12-17')).toBeNull();
  });

  it('returns a stale fallback when every result is older than the window', () => {
    const results = [
      result(5000, 1500, '2026-09-01', true),
      result(10_000, 4200, '2026-09-20', false),
    ];
    const selected = expectSelection(results, '2026-12-17');

    expect(selected.confidence).toBe('stale');
    expect(selected.result).toBe(results[1]);
  });
});

describe('AC-F04-4 — future-dated results are ignored entirely', () => {
  it('lets an older valid all-out candidate win over a faster future-dated result', () => {
    const valid = result(21_097.5, 8542, '2026-11-20', true);
    const future = result(5000, 1200, '2026-12-18', true);

    expect(referenceVdot(future.distance_m, future.time_s)).toBeGreaterThan(
      referenceVdot(valid.distance_m, valid.time_s),
    );

    const selected = expectSelection([valid, future], '2026-12-17');

    expect(selected.confidence).toBe('measured');
    expect(selected.result).toBe(valid);
  });

  it('ignores a result dated exactly now + 1 day', () => {
    const results = [result(5000, 1500, '2026-12-18', true)];

    expect(selectBaselineVdot(results, '2026-12-17')).toBeNull();
  });

  it('returns null when only future-dated results exist (never a stale future result)', () => {
    const results = [
      result(5000, 1500, '2027-01-01', true),
      result(10_000, 4200, '2027-02-01', false),
    ];

    expect(selectBaselineVdot(results, '2026-12-17')).toBeNull();
  });

  it('never uses a future non-all-out result as the stale fallback', () => {
    const futureOnly = [result(10_000, 3600, '2027-03-01', false)];
    expect(selectBaselineVdot(futureOnly, '2026-12-17')).toBeNull();

    const past = result(10_000, 4200, '2026-11-01', false);
    const future = result(5000, 1200, '2027-03-01', false);
    const selected = expectSelection([past, future], '2026-12-17');

    expect(selected.confidence).toBe('stale');
    expect(selected.result).toBe(past);
  });
});
