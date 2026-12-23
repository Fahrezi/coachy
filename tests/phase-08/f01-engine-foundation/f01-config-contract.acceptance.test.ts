/**
 * Phase 08 F01 — frozen ENGINE_CONFIG contract (REQ-F01-4, AC-F01-3; DR-97
 * items 8-9). One deep-frozen object carries every engine threshold and reuses
 * the shared REVIEW_CONFIG by identity (never a duplicated copy).
 */
import { describe, expect, it } from 'vitest';

import { REVIEW_CONFIG } from '@coach/shared';

import { ENGINE_CONFIG } from '../../../packages/coach-engine/src/index';

function assertDeepFrozen(value: unknown): void {
  if (typeof value !== 'object' || value === null) {
    return;
  }
  expect(Object.isFrozen(value)).toBe(true);
  for (const child of Object.values(value as Record<string, unknown>)) {
    assertDeepFrozen(child);
  }
}

describe('AC-F01-3 — ENGINE_CONFIG is deep-frozen and reuses REVIEW_CONFIG', () => {
  it('is frozen at every level', () => {
    assertDeepFrozen(ENGINE_CONFIG);
    expect(Object.isFrozen(ENGINE_CONFIG.review)).toBe(true);
    expect(Object.isFrozen(ENGINE_CONFIG.expectedRpe)).toBe(true);
  });

  it('exposes the shared REVIEW_CONFIG by identity and derives aliases from it', () => {
    expect(ENGINE_CONFIG.review).toBe(REVIEW_CONFIG);
    expect(ENGINE_CONFIG.plateStepKg).toBe(REVIEW_CONFIG.strength.upperStepKg);
    expect(ENGINE_CONFIG.lowerBodyPlateStepKg).toBe(REVIEW_CONFIG.strength.lowerStepKg);
    expect(ENGINE_CONFIG.maxStrengthSets).toBe(REVIEW_CONFIG.strength.maxSetsDefault);
    expect(ENGINE_CONFIG.reduceWeightPctMin).toBe(REVIEW_CONFIG.strength.reduceWeightPct[0]);
    expect(ENGINE_CONFIG.reduceWeightPctMax).toBe(REVIEW_CONFIG.strength.reduceWeightPct[1]);
  });
});

describe('REQ-F01-4 — every engine threshold is present with its DR-97 default', () => {
  it('carries the adjustment defaults, ranges and readiness thresholds', () => {
    expect(ENGINE_CONFIG).toMatchObject({
      horizonDays: 14,
      weeklyLimitDays: 7,
      maxWeeklyIncreasePctDefault: 10,
      weeklyIncreaseFloorKm: 0.11,
      reduceVolumePctMin: 5,
      reduceVolumePctMax: 30,
      slowBySecondsPerKmMin: 5,
      slowBySecondsPerKmMax: 20,
      adjustPaceDefaultWeeks: 2,
      recoveryWeekFactorDefault: 0.7,
      painAlertWindowDays: 7,
      strengthProgressionDays: 7,
      lastHeavySessionDaysBeforeRace: 10,
      plateStepKg: 2.5,
      maxStrengthSets: 4,
      reduceWeightPctMin: 5,
      reduceWeightPctMax: 10,
      paceAllowanceMode: 'max_goal_and_threshold',
      painWindowDays: 7,
      lowFeelRunWindow: 3,
      lowFeelRunMinCount: 2,
      lowFeelRunRpeDelta: 2,
      soreRedConsecutive: 2,
      niggleWindowDays: 7,
      lowFeelStreak: 2,
      soreAmberMin: 2,
      loadRatioWindowDays: 7,
      chronicWindowDays: 28,
      emptyTankWindowDays: 7,
    });

    expect(ENGINE_CONFIG.expectedRpe).toEqual({
      easy: 5,
      long: 7,
      quality: 8,
      race: 9,
      test: 9,
      default: 6,
    });
  });
});
