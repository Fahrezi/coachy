/**
 * F04 QA acceptance — seeded property test over 10,000 randomized fixtures.
 *
 * Deterministic mulberry32 seed (no ambient randomness, no clock). Each case
 * draws 0-6 results with dates from 90 days before `now` to 10 days after it,
 * four realistic (distance, time) pairs, duplicates, exact VDOT ties and
 * random `allOut` flags. The selection must equal an independent REQ-F04-2
 * reference (`f04-oracle.ts`): the measured winner is the highest-VDOT in-window
 * all-out result (tie: later date, then earlier index); otherwise the most
 * recent result of any kind is `stale` (tie: higher VDOT, then earlier index);
 * future results are ignored; an empty/all-future input is `null`.
 */
import { describe, expect, it } from 'vitest';

import { selectBaselineVdot } from '../../../packages/fitness/src/baseline';
import type { RunResultLike } from '../../../packages/fitness/src/baseline';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';
import { dateOfDayNumber, dayNumber, mulberry32, referenceSelect } from './f04-oracle';

const NOW = '2026-12-17';
const NOW_DAY = dayNumber(NOW);

const DISTANCE_TIME_PAIRS = [
  [5000, 1200],
  [5000, 1500],
  [10_000, 2400],
  [10_000, 4200],
  [21_097.5, 8542],
  [42_195, 14_400],
] as const;

const pick = <T>(next: () => number, values: readonly T[]): T =>
  values[Math.floor(next() * values.length)];

function buildCase(next: () => number): RunResultLike[] {
  const count = Math.floor(next() * 7); // 0..6 results
  const results: RunResultLike[] = [];

  for (let index = 0; index < count; index += 1) {
    const offsetDays = Math.floor(next() * 101) - 90; // -90..+10
    const [distance_m, time_s] = pick(next, DISTANCE_TIME_PAIRS);

    results.push({
      distance_m,
      time_s,
      date: dateOfDayNumber(NOW_DAY + offsetDays),
      allOut: next() < 0.5,
    });
  }

  // Frequently duplicate an entry (same distance/time/date) so the exact VDOT
  // tie-breaks (later date first, then earlier index) are exercised.
  if (results.length > 0 && next() < 0.35) {
    const source = pick(next, results);
    results.push({ ...source });
  }

  if (results.length > 0 && next() < 0.2) {
    results.push({ ...pick(next, results), allOut: true });
  }

  return results;
}

describe('REQ-F04-2 — 10,000 seeded selection cases match the independent reference', () => {
  it('agrees on the chosen index, confidence, reference and unrounded VDOT', () => {
    const next = mulberry32(0x0f04c0de);
    const failures: string[] = [];

    for (let testCase = 0; testCase < 10_000; testCase += 1) {
      const results = buildCase(next);
      const expected = referenceSelect(results, NOW);
      const selected = selectBaselineVdot(results, NOW);

      if (expected === null) {
        if (selected !== null) {
          failures.push(`case ${testCase}: expected null, got ${JSON.stringify(selected)}`);
        }
        continue;
      }

      if (selected === null) {
        failures.push(`case ${testCase}: expected index ${expected.index}, got null`);
        continue;
      }

      if (selected.confidence !== expected.confidence) {
        failures.push(
          `case ${testCase}: confidence ${selected.confidence} != ${expected.confidence}`,
        );
      }
      if (selected.result !== results[expected.index]) {
        failures.push(
          `case ${testCase}: chose a different result object than index ${expected.index}`,
        );
      }
      if (
        selected.vdot !==
        vdotFromResult(results[expected.index].distance_m, results[expected.index].time_s)
      ) {
        failures.push(`case ${testCase}: vdot is not the unrounded vdotFromResult value`);
      }
      if (Math.abs(selected.vdot - expected.vdot) > 1e-9) {
        failures.push(`case ${testCase}: vdot ${selected.vdot} != oracle ${expected.vdot}`);
      }
      if (Object.keys(selected).sort().join(',') !== 'confidence,result,vdot') {
        failures.push(`case ${testCase}: unexpected output shape`);
      }

      if (failures.length >= 10) {
        break;
      }
    }

    expect(failures).toEqual([]);
  }, 60_000);

  it('the generator really produces empty, all-future, in-window, fallback and tie cases', () => {
    const next = mulberry32(0x0f04c0de);
    const seen = {
      empty: 0,
      allFuture: 0,
      measured: 0,
      stale: 0,
      nullResult: 0,
      exactTie: 0,
      windowEdge: 0,
    };

    for (let testCase = 0; testCase < 10_000; testCase += 1) {
      const results = buildCase(next);
      const expected = referenceSelect(results, NOW);

      if (results.length === 0) {
        seen.empty += 1;
      }
      if (results.length > 0 && results.every((entry) => dayNumber(entry.date) > NOW_DAY)) {
        seen.allFuture += 1;
      }
      if (expected === null) {
        seen.nullResult += 1;
      } else if (expected.confidence === 'measured') {
        seen.measured += 1;
      } else {
        seen.stale += 1;
      }

      if (expected !== null) {
        const winner = results[expected.index];
        const sameVdot = results.filter(
          (entry) => entry.distance_m === winner.distance_m && entry.time_s === winner.time_s,
        );
        if (sameVdot.length > 1) {
          seen.exactTie += 1;
        }
      }

      if (
        results.some((entry) => {
          const day = dayNumber(entry.date);
          return day === NOW_DAY || day === NOW_DAY - 56 || day === NOW_DAY + 1;
        })
      ) {
        seen.windowEdge += 1;
      }
    }

    // Anti-vacuity: every branch of the contract is reached by the generator.
    expect(seen.empty).toBeGreaterThan(0);
    expect(seen.allFuture).toBeGreaterThan(0);
    expect(seen.measured).toBeGreaterThan(0);
    expect(seen.stale).toBeGreaterThan(0);
    expect(seen.nullResult).toBeGreaterThan(0);
    expect(seen.exactTie).toBeGreaterThan(0);
    expect(seen.windowEdge).toBeGreaterThan(0);
  });
});
