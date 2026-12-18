/**
 * F05 QA acceptance — seeded property test over 10,000 randomized cases.
 *
 * Deterministic mulberry32 seed (no ambient randomness, no clock). Each case
 * draws a current VDOT, a horizon, a goal (realistic pairs, random valid
 * pairs, and engineered boundary / zero-gain / negative-gain cases) and
 * sometimes an override config (thresholds + `bGoalRates`). The result must
 * match the independent oracle (`f05-oracle.ts`) on every field:
 * `goalVdot`, `neededGain`, `neededRate`, the label (DR-38 item 2), the table
 * row count/rates/vdotAfterWeeks and each equivalent-time column, and the
 * five/six-key shapes; no value may be NaN or Infinity.
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import type { FitnessConfig } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { feasibility } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';
import { mulberry32, referenceFeasibility } from './f05-oracle';

const DISTANCES = [5000, 10_000, 21_097.5, 42_195] as const;
const BOUNDARY_WEEKS = [5, 10, 20, 30] as const;
const RATE_POOL = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35] as const;
const REALISTIC_POOL = [0.05, 0.1, 0.15, 0.2, 0.3, 0.5] as const;
const AMBITIOUS_DELTAS = [0, 0.05, 0.1, 0.15, 0.3] as const;

const pick = <T>(next: () => number, values: readonly T[]): T =>
  values[Math.floor(next() * values.length)];

interface Case {
  currentVdot: number;
  goalDistance: number;
  goalTime: number;
  weeks: number;
  config: FitnessConfig;
  kind: 'boundary' | 'zero-gain' | 'realistic-pair' | 'random-pair';
  boundaryTarget: number | null;
}

function pickRates(next: () => number): readonly number[] {
  const count = 1 + Math.floor(next() * 6);
  const pool = [...RATE_POOL];
  const chosen: number[] = [];

  for (let index = 0; index < count && pool.length > 0; index += 1) {
    const [picked] = pool.splice(Math.floor(next() * pool.length), 1);
    chosen.push(picked);
  }

  return Object.freeze(chosen.sort((left, right) => left - right));
}

function buildConfig(next: () => number): FitnessConfig {
  if (next() < 0.25) {
    const realisticMaxRate = pick(next, REALISTIC_POOL);
    const ambitiousMaxRate = realisticMaxRate + pick(next, AMBITIOUS_DELTAS);

    return Object.freeze({
      ...FITNESS_CONFIG,
      realisticMaxRate,
      ambitiousMaxRate,
      bGoalRates: pickRates(next),
    });
  }

  return FITNESS_CONFIG;
}

function buildCase(next: () => number): Case {
  const config = buildConfig(next);
  const mode = next();

  if (mode < 0.12) {
    // Engineered exact-boundary case: exact rate at one of the thresholds.
    const goal =
      next() < 0.5 ? { distance: 42_195, time: 14_400 } : { distance: 10_000, time: 3300 };
    const goalVdot = vdotFromResult(goal.distance, goal.time);
    const weeks = pick(next, BOUNDARY_WEEKS);
    const target = next() < 0.5 ? config.realisticMaxRate : config.ambitiousMaxRate;
    const currentVdot = goalVdot - target * weeks;

    return {
      currentVdot,
      goalDistance: goal.distance,
      goalTime: goal.time,
      weeks,
      config,
      kind: 'boundary',
      boundaryTarget: target,
    };
  }

  if (mode < 0.2) {
    // goalVdot exactly equal to currentVdot → neededGain === 0.
    const goal = pick(next, [
      { distance: 21_097.5, time: 8542 },
      { distance: 5000, time: 1500 },
      { distance: 42_195, time: 14_400 },
    ] as const);
    const goalVdot = vdotFromResult(goal.distance, goal.time);
    const weeks = 1 + Math.floor(next() * 52);

    return {
      currentVdot: goalVdot,
      goalDistance: goal.distance,
      goalTime: goal.time,
      weeks,
      config,
      kind: 'zero-gain',
      boundaryTarget: null,
    };
  }

  if (mode < 0.7) {
    // Realistic pair: goal time is a whole-second equivalent of a drawn VDOT.
    const goalDistance = pick(next, DISTANCES);
    const targetVdot = 10 + next() * 70;
    const goalTime = equivalentTime(targetVdot, goalDistance);
    const currentVdot = 15 + next() * 55;
    const weeks = 1 + Math.floor(next() * 52);

    return {
      currentVdot,
      goalDistance,
      goalTime,
      weeks,
      config,
      kind: 'realistic-pair',
      boundaryTarget: null,
    };
  }

  // Random valid pair (may produce a negative goal VDOT → negative gain).
  const goalDistance = Math.floor(100 + next() * 41_900);
  const goalTime = Math.floor(60 + next() * 30_000);
  const currentVdot = 15 + next() * 55;
  const weeks = 1 + Math.floor(next() * 52);

  return {
    currentVdot,
    goalDistance,
    goalTime,
    weeks,
    config,
    kind: 'random-pair',
    boundaryTarget: null,
  };
}

describe('REQ-F05-2/3/4 — 10,000 seeded cases match the independent oracle', () => {
  it('agrees on every field of the contract and exercises every branch', () => {
    const next = mulberry32(0x0f05fea5);
    const failures: string[] = [];
    const seen = {
      realistic: 0,
      ambitious: 0,
      unlikely: 0,
      exactBoundary: 0,
      negativeGain: 0,
      zeroGain: 0,
      weeksOne: 0,
      customConfig: 0,
      customRates: 0,
      singleRate: 0,
      realisticPair: 0,
      randomPair: 0,
    };

    for (let testCase = 0; testCase < 10_000; testCase += 1) {
      const testInput = buildCase(next);
      const expected = referenceFeasibility(
        testInput.currentVdot,
        testInput.goalDistance,
        testInput.goalTime,
        testInput.weeks,
        testInput.config,
      );
      let actual;

      try {
        actual = feasibility(
          testInput.currentVdot,
          testInput.goalDistance,
          testInput.goalTime,
          testInput.weeks,
          testInput.config,
        );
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
      seen[expected.label] += 1;
      if (testInput.kind === 'boundary' && expected.neededRate === testInput.boundaryTarget) {
        seen.exactBoundary += 1;
      }
      if (expected.neededGain < 0) {
        seen.negativeGain += 1;
      }
      if (expected.neededGain === 0) {
        seen.zeroGain += 1;
      }
      if (testInput.weeks === 1) {
        seen.weeksOne += 1;
      }
      if (testInput.config !== FITNESS_CONFIG) {
        seen.customConfig += 1;
      }
      if (testInput.config.bGoalRates !== FITNESS_CONFIG.bGoalRates) {
        seen.customRates += 1;
      }
      if (testInput.config.bGoalRates.length === 1) {
        seen.singleRate += 1;
      }
      if (testInput.kind === 'realistic-pair') {
        seen.realisticPair += 1;
      }
      if (testInput.kind === 'random-pair') {
        seen.randomPair += 1;
      }

      // Shapes and contract fields.
      if (Object.keys(actual).join(',') !== 'goalVdot,neededGain,neededRate,label,bGoalTable') {
        fail('result keys/order drifted');
      }
      if (actual.goalVdot !== expected.goalVdot) {
        fail(`goalVdot ${actual.goalVdot} !== ${expected.goalVdot}`);
      }
      if (Math.abs(actual.neededGain - expected.neededGain) > 1e-9) {
        fail(`neededGain ${actual.neededGain} !== ${expected.neededGain}`);
      }
      if (Math.abs(actual.neededRate - expected.neededRate) > 1e-12) {
        fail(`neededRate ${actual.neededRate} !== ${expected.neededRate}`);
      }
      if (actual.label !== expected.label) {
        fail(`label ${actual.label} !== ${expected.label}`);
      }

      if (!Number.isFinite(actual.goalVdot) || !Number.isFinite(actual.neededRate)) {
        fail('non-finite goal arithmetic in a valid result');
      }

      if (actual.bGoalTable.length !== testInput.config.bGoalRates.length) {
        fail(
          `bGoalTable length ${actual.bGoalTable.length} !== ${testInput.config.bGoalRates.length}`,
        );
      }

      const [fiveK, tenK, half, marathon] = testInput.config.predictionDistancesM;
      for (let rowIndex = 0; rowIndex < actual.bGoalTable.length; rowIndex += 1) {
        const row = actual.bGoalTable[rowIndex];
        const oracleRow = expected.bGoalTable[rowIndex];

        if (oracleRow === undefined) {
          break;
        }
        if (
          Object.keys(row).join(',') !==
          'ratePerWeek,vdotAfterWeeks,fiveKTime_s,tenKTime_s,halfTime_s,marathonTime_s'
        ) {
          fail(`row ${rowIndex}: keys/order drifted`);
        }
        if (row.ratePerWeek !== testInput.config.bGoalRates[rowIndex]) {
          fail(`row ${rowIndex}: ratePerWeek ${row.ratePerWeek} not verbatim from config`);
        }
        if (Math.abs(row.vdotAfterWeeks - oracleRow.vdotAfterWeeks) > 1e-9) {
          fail(
            `row ${rowIndex}: vdotAfterWeeks ${row.vdotAfterWeeks} !== ${oracleRow.vdotAfterWeeks}`,
          );
        }
        for (const key of ['vdotAfterWeeks'] as const) {
          if (!Number.isFinite(row[key])) {
            fail(`row ${rowIndex}: ${key} not finite`);
          }
        }

        const columns = [
          [row.fiveKTime_s, oracleRow.fiveKTime_s, fiveK, 'fiveKTime_s'],
          [row.tenKTime_s, oracleRow.tenKTime_s, tenK, 'tenKTime_s'],
          [row.halfTime_s, oracleRow.halfTime_s, half, 'halfTime_s'],
          [row.marathonTime_s, oracleRow.marathonTime_s, marathon, 'marathonTime_s'],
        ] as const;

        for (const [actualTime, oracleTime, distance, name] of columns) {
          if (!Number.isInteger(actualTime) || actualTime <= 0) {
            fail(`row ${rowIndex}: ${name} ${actualTime} is not a positive integer`);
          }
          if (actualTime !== equivalentTime(row.vdotAfterWeeks, distance)) {
            fail(`row ${rowIndex}: ${name} is not equivalentTime(vdotAfterWeeks, d)`);
          }
          if (Math.abs(actualTime - oracleTime) > 1) {
            fail(`row ${rowIndex}: ${name} ${actualTime} drifts from oracle ${oracleTime}`);
          }
        }

        if (!(
          row.marathonTime_s > row.halfTime_s &&
          row.halfTime_s > row.tenKTime_s &&
          row.tenKTime_s > row.fiveKTime_s
        )) {
          fail(`row ${rowIndex}: times not strictly ordered marathon > half > tenK > fiveK`);
        }
      }

      if (failures.length >= 10) {
        break;
      }
    }

    expect(failures).toEqual([]);

    // Anti-vacuity: every branch of the contract was reached.
    expect(seen.realistic).toBeGreaterThan(0);
    expect(seen.ambitious).toBeGreaterThan(0);
    expect(seen.unlikely).toBeGreaterThan(0);
    expect(seen.exactBoundary).toBeGreaterThan(0);
    expect(seen.negativeGain).toBeGreaterThan(0);
    expect(seen.zeroGain).toBeGreaterThan(0);
    expect(seen.weeksOne).toBeGreaterThan(0);
    expect(seen.customConfig).toBeGreaterThan(0);
    expect(seen.customRates).toBeGreaterThan(0);
    expect(seen.singleRate).toBeGreaterThan(0);
    expect(seen.realisticPair).toBeGreaterThan(0);
    expect(seen.randomPair).toBeGreaterThan(0);
  }, 120_000);
});
