/**
 * F03 QA acceptance — AC-F03-1 / AC-F03-2: the Appendix C training-pace rows.
 *
 * Written from the card (`docs/reports/phase-03/features/F03-training-paces.md`)
 * and `COACH_APP_BUILD_PLAN_V2.md` §3.2 / Appendix C before reading the
 * implementation. Expected values are the printed Appendix C numbers with the
 * spec's inclusive ±2 s/km tolerance; the half-up formula check compares against
 * an independent quadratic solution of `vo2(v) = fraction * vdot` using the
 * spec fractions (not any implementation output).
 */
import { describe, expect, it } from 'vitest';

import { FITNESS_CONFIG } from '../../../packages/fitness/src/config';
import { equivalentTime } from '../../../packages/fitness/src/equivalent-time';
import { trainingPaces } from '../../../packages/fitness/src/paces';
import type { TrainingPaces } from '../../../packages/fitness/src/paces';

const KEYS = ['easySlow', 'easyFast', 'marathon', 'threshold', 'interval', 'repetition'] as const;

/** §3.2 / REQ-F03-2 fractions, as printed in the spec. */
const FRACTIONS: Record<(typeof KEYS)[number], number> = {
  easySlow: 0.59,
  easyFast: 0.74,
  marathon: 0, // marathon is not fraction-based (equivalent time / 42.195 km)
  threshold: 0.88,
  interval: 0.98,
  repetition: 1.05,
};

const FRACTION_KEYS = ['easySlow', 'easyFast', 'threshold', 'interval', 'repetition'] as const;

/** Independent spec reference: positive root of the §3.2 quadratic, half-up s/km. */
function referencePaceAtFraction(vdot: number, fraction: number): number {
  const a = 0.000104;
  const b = 0.182258;
  const c = -(4.6 + fraction * vdot);
  const velocity = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);

  return Math.floor((1000 / velocity) * 60 + 0.5);
}

function assertPositiveWholeIntegers(paces: TrainingPaces): void {
  for (const key of KEYS) {
    const value = paces[key];
    expect(Number.isInteger(value), `${key} must be an integer, got ${value}`).toBe(true);
    expect(Number.isFinite(value), `${key} must be finite, got ${value}`).toBe(true);
    expect(value, `${key} must be >= 1, got ${value}`).toBeGreaterThanOrEqual(1);
  }
}

describe('FITNESS_CONFIG carries the §3.2 pace fractions', () => {
  it('matches the spec fractions verbatim', () => {
    expect(FITNESS_CONFIG.easySlowFraction).toBe(0.59);
    expect(FITNESS_CONFIG.easyFastFraction).toBe(0.74);
    expect(FITNESS_CONFIG.thresholdFraction).toBe(0.88);
    expect(FITNESS_CONFIG.intervalFraction).toBe(0.98);
    expect(FITNESS_CONFIG.repetitionFraction).toBe(1.05);
  });
});

describe('AC-F03-1 — Appendix C row 3 at trainingPaces(29.7)', () => {
  const EXPECTED = {
    easySlow: 526,
    easyFast: 443,
    marathon: 415,
    threshold: 387,
    interval: 355,
    repetition: 336,
  } as const;

  it('every pace is within ±2 s/km inclusive of the printed Appendix value', () => {
    const paces = trainingPaces(29.7);

    for (const key of KEYS) {
      expect(
        Math.abs(paces[key] - EXPECTED[key]),
        `${key}: got ${paces[key]}, expected ${EXPECTED[key]} ±2 s/km`,
      ).toBeLessThanOrEqual(2);
    }
  });

  it('returns exactly the six contracted keys in the contracted order', () => {
    const paces = trainingPaces(29.7);

    expect(Object.keys(paces)).toEqual([...KEYS]);
    expect(Object.keys(paces)).toHaveLength(6);
  });

  it('returns six positive whole integers with easyFast < easySlow', () => {
    const paces = trainingPaces(29.7);

    assertPositiveWholeIntegers(paces);
    expect(paces.easyFast).toBeLessThan(paces.easySlow);
  });
});

describe('AC-F03-2 — Appendix C row 6 at trainingPaces(37.9)', () => {
  const EXPECTED = {
    easySlow: 437,
    easyFast: 366,
    marathon: 341,
    threshold: 319,
    interval: 293,
    repetition: 277,
  } as const;

  it('every pace is within ±2 s/km inclusive of the printed Appendix value', () => {
    const paces = trainingPaces(37.9);

    for (const key of KEYS) {
      expect(
        Math.abs(paces[key] - EXPECTED[key]),
        `${key}: got ${paces[key]}, expected ${EXPECTED[key]} ±2 s/km`,
      ).toBeLessThanOrEqual(2);
    }
  });

  it('returns exactly the six contracted keys in the contracted order', () => {
    const paces = trainingPaces(37.9);

    expect(Object.keys(paces)).toEqual([...KEYS]);
    expect(Object.keys(paces)).toHaveLength(6);
  });

  it('returns six positive whole integers with easyFast < easySlow', () => {
    const paces = trainingPaces(37.9);

    assertPositiveWholeIntegers(paces);
    expect(paces.easyFast).toBeLessThan(paces.easySlow);
  });
});

describe('REQ-F03-2 / REQ-F03-4 — half-up formula against an independent reference', () => {
  it.each([29.7, 37.9])(
    'fraction paces at VDOT %s equal the independent quadratic half-up reference exactly',
    (vdot) => {
      const paces = trainingPaces(vdot);

      for (const key of FRACTION_KEYS) {
        expect(
          paces[key],
          `${key} at VDOT ${vdot}: got ${paces[key]}, reference ${referencePaceAtFraction(
            vdot,
            FRACTIONS[key],
          )}`,
        ).toBe(referencePaceAtFraction(vdot, FRACTIONS[key]));
      }
    },
  );

  it.each([29.7, 37.9])(
    'marathon pace at VDOT %s is half-up equivalentTime(vdot, 42195) / 42.195',
    (vdot) => {
      const expected = Math.floor(equivalentTime(vdot, 42_195) / 42.195 + 0.5);

      expect(trainingPaces(vdot).marathon).toBe(expected);
    },
  );

  it('the independent reference is not vacuous (it distinguishes half-up from truncate)', () => {
    // ~355.67 s/km at VDOT 29.7 interval: truncate = 355, half-up = 356.
    const a = 0.000104;
    const b = 0.182258;
    const c = -(4.6 + 0.98 * 29.7);
    const velocity = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    const rawPace = (1000 / velocity) * 60;

    expect(rawPace).toBeGreaterThan(355);
    expect(rawPace).toBeLessThan(356);
    expect(Math.floor(rawPace)).toBe(355);
    expect(Math.floor(rawPace + 0.5)).toBe(356);
    expect(referencePaceAtFraction(29.7, 0.98)).toBe(356);
  });
});
