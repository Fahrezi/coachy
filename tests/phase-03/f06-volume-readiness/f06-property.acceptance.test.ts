/**
 * F06 QA acceptance — seeded property test over 10,000 randomized cases.
 *
 * Deterministic mulberry32 seed (no ambient randomness, no clock). Every case
 * is a valid input tuple (the guards of REQ-F06-8 are respected by generation)
 * and the result must match the independent oracle on all eleven fields:
 * ready/volumeReady/longRunReady, the four week counts, the share, the strict
 * flag and `longRunRampAllowed === longRunShareExceedsLimit`. Engineered cases
 * hit the exact boundaries (weeks equal to a need, share equal to the
 * allowance, flat volume/long-run targets, weeksAvailable 0).
 */
import { describe, expect, it } from 'vitest';

import { volumeReadiness } from '../../../packages/fitness/src/volume';
import { mulberry32, referenceVolumeReadiness } from './f06-oracle';

const AVG_POOL = [0.5, 5, 10, 20, 30, 50, 60, 80] as const;
const PEAK_LONG_POOL = [1, 5, 12, 21.1, 30, 42.195] as const;
const PCT_POOL = [0.5, 1, 2, 5, 10, 15, 20, 25, 50] as const;
const ALLOW_POOL = [0, 0.3, 0.5, 0.6, 0.682, 0.7, 0.9, 1, 1.5] as const;
const MAX_LONG_POOL = [0, 30, 100] as const;
const STEP_POOL = [0.25, 0.5, 1, 1.5, 2, 5] as const;
const WEEK_POOL = [1, 5, 10, 20, 30] as const;

const pick = <T>(next: () => number, values: readonly T[]): T =>
  values[Math.floor(next() * values.length)];

interface Case {
  profile: { avgWeeklyKm4w: number; longestRecentRunKm: number };
  constraints: {
    maxWeeklyIncreasePct: number;
    allowLongRunShareAbove: number;
    maxLongRunKm: number;
    peakWeeklyKm: number;
    peakLongRunKm: number;
    longRunStepKm: number;
  };
  weeksAvailable: number;
  kind:
    | 'flat-volume'
    | 'flat-long'
    | 'exact-share'
    | 'exact-need-volume'
    | 'exact-need-long'
    | 'zero-weeks'
    | 'random';
}

function buildCase(next: () => number): Case {
  const mode = next();

  if (mode < 0.1) {
    // Flat volume target: peakWeeklyKm <= avgWeeklyKm4w.
    const peakLongRunKm = pick(next, PEAK_LONG_POOL);
    const avgWeeklyKm4w = peakLongRunKm + pick(next, WEEK_POOL);
    const peakWeeklyKm = peakLongRunKm + next() * Math.max(0, avgWeeklyKm4w - peakLongRunKm);
    return {
      profile: { avgWeeklyKm4w, longestRecentRunKm: next() * peakLongRunKm },
      constraints: {
        maxWeeklyIncreasePct: pick(next, PCT_POOL),
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: pick(next, STEP_POOL),
      },
      weeksAvailable: Math.floor(next() * 45),
      kind: 'flat-volume',
    };
  }

  if (mode < 0.2) {
    // Flat long run: peakLongRunKm <= longestRecentRunKm.
    const peakLongRunKm = pick(next, PEAK_LONG_POOL);
    const longestRecentRunKm = peakLongRunKm + next() * 20;
    const peakWeeklyKm = peakLongRunKm * (1 + next() * 5);
    return {
      profile: { avgWeeklyKm4w: pick(next, AVG_POOL), longestRecentRunKm },
      constraints: {
        maxWeeklyIncreasePct: pick(next, PCT_POOL),
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: pick(next, STEP_POOL),
      },
      weeksAvailable: Math.floor(next() * 45),
      kind: 'flat-long',
    };
  }

  if (mode < 0.3) {
    // Exact share edge: 30 / 50 with allow 0.6 (equal) or 0.601 (above by 0.001).
    const allow = next() < 0.5 ? 0.6 : 0.601;
    return {
      profile: { avgWeeklyKm4w: 20, longestRecentRunKm: 12 },
      constraints: {
        maxWeeklyIncreasePct: 10,
        allowLongRunShareAbove: allow,
        maxLongRunKm: 30,
        peakWeeklyKm: 50,
        peakLongRunKm: 30,
        longRunStepKm: 1,
      },
      weeksAvailable: Math.floor(next() * 25),
      kind: 'exact-share',
    };
  }

  if (mode < 0.42) {
    // Exact-need boundary on the volume side: long run already at peak.
    const avgWeeklyKm4w = pick(next, AVG_POOL);
    const peakWeeklyKm = avgWeeklyKm4w * (1 + next() * 3);
    const peakLongRunKm = Math.min(peakWeeklyKm, pick(next, PEAK_LONG_POOL));
    const pct = pick(next, PCT_POOL);
    const need = Math.ceil(Math.log(peakWeeklyKm / avgWeeklyKm4w) / Math.log(1 + pct / 100));
    const delta = next() < 0.5 ? 0 : -1;
    return {
      profile: { avgWeeklyKm4w, longestRecentRunKm: peakLongRunKm },
      constraints: {
        maxWeeklyIncreasePct: pct,
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: pick(next, STEP_POOL),
      },
      weeksAvailable: Math.max(0, need + delta),
      kind: 'exact-need-volume',
    };
  }

  if (mode < 0.54) {
    // Exact-need boundary on the long-run side: volume already at peak.
    const peakLongRunKm = pick(next, PEAK_LONG_POOL);
    const peakWeeklyKm = peakLongRunKm * (1 + next() * 2);
    const longestRecentRunKm = next() * peakLongRunKm;
    const step = pick(next, STEP_POOL);
    const need = Math.ceil((peakLongRunKm - longestRecentRunKm) / step);
    const delta = next() < 0.5 ? 0 : -1;
    return {
      profile: {
        avgWeeklyKm4w: peakWeeklyKm * (1 + next() * 2),
        longestRecentRunKm,
      },
      constraints: {
        maxWeeklyIncreasePct: pick(next, PCT_POOL),
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: step,
      },
      weeksAvailable: Math.max(0, need + delta),
      kind: 'exact-need-long',
    };
  }

  if (mode < 0.62) {
    // weeksAvailable 0.
    const peakLongRunKm = pick(next, PEAK_LONG_POOL);
    const peakWeeklyKm = peakLongRunKm * (1 + next() * 3);
    return {
      profile: {
        avgWeeklyKm4w: pick(next, AVG_POOL),
        longestRecentRunKm: next() * peakLongRunKm,
      },
      constraints: {
        maxWeeklyIncreasePct: pick(next, PCT_POOL),
        allowLongRunShareAbove: pick(next, ALLOW_POOL),
        maxLongRunKm: pick(next, MAX_LONG_POOL),
        peakWeeklyKm,
        peakLongRunKm,
        longRunStepKm: pick(next, STEP_POOL),
      },
      weeksAvailable: 0,
      kind: 'zero-weeks',
    };
  }

  // Fully random valid tuple.
  const peakLongRunKm = pick(next, PEAK_LONG_POOL) * (0.5 + next());
  const peakWeeklyKm = peakLongRunKm * (1 + next() * 4);
  const avgWeeklyKm4w = 0.25 + next() * 90;
  const longestRecentRunKm = next() * peakLongRunKm;
  return {
    profile: { avgWeeklyKm4w, longestRecentRunKm },
    constraints: {
      maxWeeklyIncreasePct: pick(next, PCT_POOL),
      allowLongRunShareAbove: pick(next, ALLOW_POOL),
      maxLongRunKm: pick(next, MAX_LONG_POOL),
      peakWeeklyKm,
      peakLongRunKm,
      longRunStepKm: pick(next, STEP_POOL),
    },
    weeksAvailable: Math.floor(next() * 60),
    kind: 'random',
  };
}

describe('REQ-F06-3..6 — 10,000 seeded cases match the independent oracle', () => {
  it('agrees on all eleven fields and exercises every branch', () => {
    const next = mulberry32(0x0f06b011);
    const failures: string[] = [];
    const seen = {
      volumeRising: 0,
      volumeFlat: 0,
      longRising: 0,
      longFlat: 0,
      ready: 0,
      notReady: 0,
      flagged: 0,
      unflagged: 0,
      volumeMissing: 0,
      longRunMissing: 0,
      zeroNeeds: 0,
      exactWeeksEqual: 0,
      exactShareEdge: 0,
      weeksZero: 0,
      fractionalStep: 0,
      customAllowance: 0,
    };

    for (let testCase = 0; testCase < 10_000; testCase += 1) {
      const input = buildCase(next);
      const expected = referenceVolumeReadiness(
        input.profile,
        input.constraints,
        input.weeksAvailable,
      );
      let actual;

      try {
        actual = volumeReadiness(input.profile, input.constraints, input.weeksAvailable);
      } catch (error) {
        failures.push(`case ${testCase}: unexpected throw ${String(error)}`);
        if (failures.length >= 10) {
          break;
        }
        continue;
      }

      const fail = (message: string) => {
        if (failures.length < 10) {
          failures.push(`case ${testCase}: ${message}`);
        }
      };

      // Counters (anti-vacuity).
      if (input.constraints.peakWeeklyKm > input.profile.avgWeeklyKm4w) {
        seen.volumeRising += 1;
      } else {
        seen.volumeFlat += 1;
      }
      if (input.constraints.peakLongRunKm > input.profile.longestRecentRunKm) {
        seen.longRising += 1;
      } else {
        seen.longFlat += 1;
      }
      seen[expected.ready ? 'ready' : 'notReady'] += 1;
      seen[expected.longRunShareExceedsLimit ? 'flagged' : 'unflagged'] += 1;
      if (expected.volumeMissingWeeks > 0) {
        seen.volumeMissing += 1;
      }
      if (expected.longRunMissingWeeks > 0) {
        seen.longRunMissing += 1;
      }
      if (expected.weeksNeededVolume === 0 && expected.weeksNeededLongRun === 0) {
        seen.zeroNeeds += 1;
      }
      if (
        input.weeksAvailable === expected.weeksNeededVolume ||
        input.weeksAvailable === expected.weeksNeededLongRun
      ) {
        seen.exactWeeksEqual += 1;
      }
      if (input.kind === 'exact-share') {
        seen.exactShareEdge += 1;
      }
      if (input.weeksAvailable === 0) {
        seen.weeksZero += 1;
      }
      if (!Number.isInteger(input.constraints.longRunStepKm)) {
        seen.fractionalStep += 1;
      }
      if (input.constraints.allowLongRunShareAbove !== 0.6) {
        seen.customAllowance += 1;
      }

      if (
        Object.keys(actual).join(',') !==
        'ready,volumeReady,longRunReady,weeksNeededVolume,weeksNeededLongRun,volumeMissingWeeks,longRunMissingWeeks,missingWeeks,peakLongRunShare,longRunShareExceedsLimit,longRunRampAllowed'
      ) {
        fail('result keys/order drifted');
      }

      for (const key of [
        'ready',
        'volumeReady',
        'longRunReady',
        'weeksNeededVolume',
        'weeksNeededLongRun',
        'volumeMissingWeeks',
        'longRunMissingWeeks',
        'missingWeeks',
        'peakLongRunShare',
        'longRunShareExceedsLimit',
        'longRunRampAllowed',
      ] as const) {
        if (actual[key] !== expected[key]) {
          fail(`${key} ${String(actual[key])} !== ${String(expected[key])}`);
        }
      }

      if (!Number.isFinite(actual.peakLongRunShare)) {
        fail('non-finite share');
      }
      if (
        !Number.isInteger(actual.weeksNeededVolume) ||
        !Number.isInteger(actual.weeksNeededLongRun) ||
        actual.weeksNeededVolume < 0 ||
        actual.weeksNeededLongRun < 0
      ) {
        fail('weeksNeeded* not non-negative integers');
      }
      if (actual.missingWeeks !== Math.max(actual.volumeMissingWeeks, actual.longRunMissingWeeks)) {
        fail('missingWeeks is not the max of the two');
      }
      if (actual.ready !== (actual.volumeReady && actual.longRunReady)) {
        fail('ready is not volumeReady && longRunReady');
      }
      if (actual.longRunRampAllowed !== actual.longRunShareExceedsLimit) {
        fail('longRunRampAllowed is not the strict share flag');
      }

      if (failures.length >= 10) {
        break;
      }
    }

    expect(failures).toEqual([]);

    // Anti-vacuity: every branch of the contract was reached.
    expect(seen.volumeRising).toBeGreaterThan(0);
    expect(seen.volumeFlat).toBeGreaterThan(0);
    expect(seen.longRising).toBeGreaterThan(0);
    expect(seen.longFlat).toBeGreaterThan(0);
    expect(seen.ready).toBeGreaterThan(0);
    expect(seen.notReady).toBeGreaterThan(0);
    expect(seen.flagged).toBeGreaterThan(0);
    expect(seen.unflagged).toBeGreaterThan(0);
    expect(seen.volumeMissing).toBeGreaterThan(0);
    expect(seen.longRunMissing).toBeGreaterThan(0);
    expect(seen.zeroNeeds).toBeGreaterThan(0);
    expect(seen.exactWeeksEqual).toBeGreaterThan(0);
    expect(seen.exactShareEdge).toBeGreaterThan(0);
    expect(seen.weeksZero).toBeGreaterThan(0);
    expect(seen.fractionalStep).toBeGreaterThan(0);
    expect(seen.customAllowance).toBeGreaterThan(0);
  }, 120_000);
});
