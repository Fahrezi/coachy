import { describe, expect, it } from 'vitest';

import { REVIEW_CONFIG } from '@coach/shared';

import { ENGINE_CONFIG } from './config';

function assertDeepFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) {
    return;
  }
  expect(Object.isFrozen(value)).toBe(true);
  for (const child of Object.values(value as Record<string, unknown>)) {
    assertDeepFrozen(child);
  }
}

describe('ENGINE_CONFIG (F01 config contract)', () => {
  it('is frozen at every level', () => {
    assertDeepFrozen(ENGINE_CONFIG);
  });

  it('reuses the shared REVIEW_CONFIG instead of duplicating review thresholds', () => {
    expect(ENGINE_CONFIG.review).toBe(REVIEW_CONFIG);
    expect(ENGINE_CONFIG.plateStepKg).toBe(REVIEW_CONFIG.strength.upperStepKg);
    expect(ENGINE_CONFIG.lowerBodyPlateStepKg).toBe(REVIEW_CONFIG.strength.lowerStepKg);
    expect(ENGINE_CONFIG.maxStrengthSets).toBe(REVIEW_CONFIG.strength.maxSetsDefault);
    expect(ENGINE_CONFIG.reduceWeightPctMin).toBe(REVIEW_CONFIG.strength.reduceWeightPct[0]);
    expect(ENGINE_CONFIG.reduceWeightPctMax).toBe(REVIEW_CONFIG.strength.reduceWeightPct[1]);
  });

  it('carries the DR-97 adjustment defaults and ranges', () => {
    expect(ENGINE_CONFIG.horizonDays).toBe(14);
    expect(ENGINE_CONFIG.weeklyLimitDays).toBe(7);
    expect(ENGINE_CONFIG.maxWeeklyIncreasePctDefault).toBe(10);
    expect(ENGINE_CONFIG.weeklyIncreaseFloorKm).toBe(0.11);
    expect(ENGINE_CONFIG.reduceVolumePctMin).toBe(5);
    expect(ENGINE_CONFIG.reduceVolumePctMax).toBe(30);
    expect(ENGINE_CONFIG.slowBySecondsPerKmMin).toBe(5);
    expect(ENGINE_CONFIG.slowBySecondsPerKmMax).toBe(20);
    expect(ENGINE_CONFIG.adjustPaceDefaultWeeks).toBe(2);
    expect(ENGINE_CONFIG.recoveryWeekFactorDefault).toBe(0.7);
    expect(ENGINE_CONFIG.painAlertWindowDays).toBe(7);
    expect(ENGINE_CONFIG.strengthProgressionDays).toBe(7);
    expect(ENGINE_CONFIG.lastHeavySessionDaysBeforeRace).toBe(10);
    expect(ENGINE_CONFIG.plateStepKg).toBe(2.5);
    expect(ENGINE_CONFIG.maxStrengthSets).toBe(4);
  });

  it('carries readiness defaults and expected RPE by session kind', () => {
    expect(ENGINE_CONFIG.expectedRpe).toEqual({
      easy: 5,
      long: 7,
      quality: 8,
      race: 9,
      test: 9,
      default: 6,
    });
    expect(ENGINE_CONFIG.painWindowDays).toBe(7);
    expect(ENGINE_CONFIG.lowFeelRunWindow).toBe(3);
    expect(ENGINE_CONFIG.lowFeelRunMinCount).toBe(2);
    expect(ENGINE_CONFIG.lowFeelRunRpeDelta).toBe(2);
    expect(ENGINE_CONFIG.soreRedConsecutive).toBe(2);
    expect(ENGINE_CONFIG.niggleWindowDays).toBe(7);
    expect(ENGINE_CONFIG.lowFeelStreak).toBe(2);
    expect(ENGINE_CONFIG.soreAmberMin).toBe(2);
    expect(ENGINE_CONFIG.loadRatioWindowDays).toBe(7);
    expect(ENGINE_CONFIG.chronicWindowDays).toBe(28);
    expect(ENGINE_CONFIG.emptyTankWindowDays).toBe(7);
  });
});
