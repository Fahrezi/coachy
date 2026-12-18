/**
 * F05 QA oracle and deterministic PRNG (no ambient randomness, no clock).
 *
 * `referenceFeasibility` re-derives the card contract (REQ-F05-2/3/4) from the
 * F01/F02 primitives (`vdotFromResult`, `equivalentTime`) and the passed config
 * — independent of `feasibility.ts` — so the 10,000 seeded cases can compare
 * every field.
 */
import type { FitnessConfig } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import type { Feasibility, FeasibilityLabel } from '../../../packages/fitness/src/feasibility';
import { vdotFromResult } from '../../../packages/fitness/src/vdot';

/** mulberry32 — deterministic 32-bit PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function referenceLabel(
  neededRate: number,
  realisticMaxRate: number,
  ambitiousMaxRate: number,
): FeasibilityLabel {
  if (neededRate <= 0 || neededRate <= realisticMaxRate) {
    return 'realistic';
  }
  if (neededRate <= ambitiousMaxRate) {
    return 'ambitious';
  }
  return 'unlikely';
}

export function referenceFeasibility(
  currentVdot: number,
  goalDistance: number,
  goalTime: number,
  weeksAvailable: number,
  config: FitnessConfig,
): {
  goalVdot: number;
  neededGain: number;
  neededRate: number;
  label: FeasibilityLabel;
  bGoalTable: Feasibility['bGoalTable'];
} {
  const goalVdot = vdotFromResult(goalDistance, goalTime);
  const neededGain = goalVdot - currentVdot;
  const neededRate = neededGain / weeksAvailable;
  const [fiveK, tenK, half, marathon] = config.predictionDistancesM;

  const bGoalTable = config.bGoalRates.map((ratePerWeek) => {
    const vdotAfterWeeks = currentVdot + ratePerWeek * weeksAvailable;

    return {
      ratePerWeek,
      vdotAfterWeeks,
      fiveKTime_s: equivalentTime(vdotAfterWeeks, fiveK),
      tenKTime_s: equivalentTime(vdotAfterWeeks, tenK),
      halfTime_s: equivalentTime(vdotAfterWeeks, half),
      marathonTime_s: equivalentTime(vdotAfterWeeks, marathon),
    };
  });

  return {
    goalVdot,
    neededGain,
    neededRate,
    label: referenceLabel(neededRate, config.realisticMaxRate, config.ambitiousMaxRate),
    bGoalTable,
  };
}
