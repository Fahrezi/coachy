import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { REVIEW_CONFIG } from './config';
import type { ReviewConfig } from './config';

/**
 * The Review §6.3 object verbatim (REQ-F08-1, AC-F08-4). Written out here on purpose instead of
 * importing anything from the module, so a changed or renamed threshold fails this test.
 */
const SPEC_CONFIG = {
  lateReviewMaxDays: 7,
  lateAfterHours: 12,
  pain: { painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 },
  challenge: { repeatCount: 3, window: 6, tipCooldownDays: 14 },
  strength: {
    rirProgressMin: 2,
    extraSetsMin: 2,
    rirAddSetMin: 3,
    maxSetsDefault: 4,
    upperStepKg: 2.5,
    lowerStepKg: 5,
    reduceWeightPct: [5, 10],
  },
  readiness: { lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 },
};

describe('REVIEW_CONFIG', () => {
  it('deep-equals the Review §6.3 object', () => {
    expect(REVIEW_CONFIG).toEqual(SPEC_CONFIG);
  });

  it('has exactly the six §6.3 top-level keys and no extra or missing key', () => {
    expect(Object.keys(REVIEW_CONFIG).sort()).toEqual([
      'challenge',
      'lateAfterHours',
      'lateReviewMaxDays',
      'pain',
      'readiness',
      'strength',
    ]);
  });

  it('has exactly the §6.3 keys in every nested object', () => {
    expect(Object.keys(REVIEW_CONFIG.pain).sort()).toEqual([
      'niggleMax',
      'painSeverityMin',
      'sameAreaDays',
    ]);
    expect(Object.keys(REVIEW_CONFIG.challenge).sort()).toEqual([
      'repeatCount',
      'tipCooldownDays',
      'window',
    ]);
    expect(Object.keys(REVIEW_CONFIG.strength).sort()).toEqual([
      'extraSetsMin',
      'lowerStepKg',
      'maxSetsDefault',
      'reduceWeightPct',
      'rirAddSetMin',
      'rirProgressMin',
      'upperStepKg',
    ]);
    expect(Object.keys(REVIEW_CONFIG.readiness).sort()).toEqual([
      'loadRatioAmber',
      'lowFeel',
      'soreRed',
    ]);
  });

  it('holds the numeric thresholds the spec fixes, including the halves and the pct pair', () => {
    expect(REVIEW_CONFIG.lateReviewMaxDays).toBe(7);
    expect(REVIEW_CONFIG.lateAfterHours).toBe(12);
    expect(REVIEW_CONFIG.pain.painSeverityMin).toBe(4);
    expect(REVIEW_CONFIG.pain.niggleMax).toBe(3);
    expect(REVIEW_CONFIG.pain.sameAreaDays).toBe(14);
    expect(REVIEW_CONFIG.strength.upperStepKg).toBe(2.5);
    expect(REVIEW_CONFIG.strength.lowerStepKg).toBe(5);
    expect(REVIEW_CONFIG.strength.reduceWeightPct).toEqual([5, 10]);
    expect(REVIEW_CONFIG.strength.reduceWeightPct).toHaveLength(2);
    expect(REVIEW_CONFIG.readiness.loadRatioAmber).toBe(1.3);
  });

  it('is frozen at every level, the reduceWeightPct array included', () => {
    expect(Object.isFrozen(REVIEW_CONFIG)).toBe(true);
    expect(Object.isFrozen(REVIEW_CONFIG.pain)).toBe(true);
    expect(Object.isFrozen(REVIEW_CONFIG.challenge)).toBe(true);
    expect(Object.isFrozen(REVIEW_CONFIG.strength)).toBe(true);
    expect(Object.isFrozen(REVIEW_CONFIG.strength.reduceWeightPct)).toBe(true);
    expect(Object.isFrozen(REVIEW_CONFIG.readiness)).toBe(true);
  });

  it('rejects a mutation of a top-level threshold in strict mode', () => {
    const mutable = REVIEW_CONFIG as unknown as { lateAfterHours: number };
    expect(() => {
      mutable.lateAfterHours = 6;
    }).toThrow(TypeError);
    expect(REVIEW_CONFIG.lateAfterHours).toBe(12);
  });

  it('rejects a mutation of a nested threshold and of the percentage pair', () => {
    const mutablePain = REVIEW_CONFIG.pain as unknown as { painSeverityMin: number };
    expect(() => {
      mutablePain.painSeverityMin = 1;
    }).toThrow(TypeError);

    const mutablePct = REVIEW_CONFIG.strength.reduceWeightPct as unknown as number[];
    expect(() => {
      mutablePct.push(20);
    }).toThrow(TypeError);

    expect(REVIEW_CONFIG.pain.painSeverityMin).toBe(4);
    expect(REVIEW_CONFIG.strength.reduceWeightPct).toEqual([5, 10]);
  });

  it('is the ReviewConfig type and is re-exported from the barrel as the same binding', () => {
    const config: ReviewConfig = REVIEW_CONFIG;
    expect(config).toBe(REVIEW_CONFIG);
    expect(barrel.REVIEW_CONFIG).toBe(REVIEW_CONFIG);
  });
});
