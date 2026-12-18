/**
 * F03 QA acceptance — seeded property test over 10,000 VDOT cases.
 *
 * Deterministic mulberry32 seed (no ambient randomness). For every generated
 * VDOT in [10, 80): six contracted keys in order, six positive whole integers,
 * strict ordering `easySlow > easyFast > marathon > threshold > interval >
 * repetition`, fraction paces equal to the independent §3.2 quadratic half-up
 * reference, marathon pace equals the half-up `equivalentTime(vdot, 42195) /
 * 42.195`, and a small VDOT increase never slows any pace down (monotonicity).
 */
import { describe, expect, it } from 'vitest';

import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { trainingPaces } from '../../../packages/fitness/src/paces';

const KEYS = ['easySlow', 'easyFast', 'marathon', 'threshold', 'interval', 'repetition'] as const;

const FRACTIONS = {
  easySlow: 0.59,
  easyFast: 0.74,
  threshold: 0.88,
  interval: 0.98,
  repetition: 1.05,
} as const;

/** Deterministic 32-bit PRNG (seeded; no ambient randomness). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function referencePaceAtFraction(vdot: number, fraction: number): number {
  const a = 0.000104;
  const b = 0.182258;
  const c = -(4.6 + fraction * vdot);
  const velocity = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);

  return Math.floor((1000 / velocity) * 60 + 0.5);
}

describe('REQ-F03-1…4 — 10,000 seeded VDOT cases', () => {
  it('all six paces are valid, ordered and match the independent spec reference', () => {
    const next = mulberry32(0x0f03c0de);
    const failures: string[] = [];

    for (let index = 0; index < 10_000; index += 1) {
      const vdot = 10 + next() * 70; // [10, 80)
      const paces = trainingPaces(vdot);

      const keys = Object.keys(paces);
      if (keys.length !== 6 || KEYS.some((key, position) => keys[position] !== key)) {
        failures.push(`case ${index} v=${vdot}: keys ${JSON.stringify(keys)}`);
        continue;
      }

      for (const key of KEYS) {
        const value = paces[key];
        if (!Number.isFinite(value) || !Number.isInteger(value) || value < 1) {
          failures.push(`case ${index} v=${vdot} ${key}: invalid ${value}`);
        }
      }
      for (let position = 0; position < KEYS.length - 1; position += 1) {
        const slower = KEYS[position];
        const faster = KEYS[position + 1];
        if (!(paces[slower] > paces[faster])) {
          failures.push(
            `case ${index} v=${vdot}: ordering ${slower}=${paces[slower]} <= ${faster}=${paces[faster]}`,
          );
        }
      }

      for (const key of Object.keys(FRACTIONS) as Array<keyof typeof FRACTIONS>) {
        const expected = referencePaceAtFraction(vdot, FRACTIONS[key]);
        if (paces[key] !== expected) {
          failures.push(`case ${index} v=${vdot} ${key}: got ${paces[key]}, reference ${expected}`);
        }
      }

      const expectedMarathon = Math.floor(equivalentTime(vdot, 42_195) / 42.195 + 0.5);
      if (paces.marathon !== expectedMarathon) {
        failures.push(
          `case ${index} v=${vdot} marathon: got ${paces.marathon}, reference ${expectedMarathon}`,
        );
      }

      const slightlyFitter = trainingPaces(vdot + 0.25);
      for (const key of KEYS) {
        if (!(slightlyFitter[key] <= paces[key])) {
          failures.push(
            `case ${index} v=${vdot} ${key}: monotonicity broke ${paces[key]} -> ${slightlyFitter[key]}`,
          );
        }
      }

      if (failures.length >= 10) {
        break;
      }
    }

    expect(failures).toEqual([]);
  }, 30_000);
});
