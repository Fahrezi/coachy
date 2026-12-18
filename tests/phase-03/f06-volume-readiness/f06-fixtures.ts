/**
 * Shared F06 QA fixtures and helpers.
 *
 * Synthetic values only: the Appendix A owner profile (`avgWeeklyKm4w` 20,
 * `longestRecentRunKm` 12) and the §4.1 template-derived constraints
 * (`maxWeeklyIncreasePct` 10, `allowLongRunShareAbove` 0.6, `maxLongRunKm` 30,
 * `peakLongRunKm` 30, `longRunStepKm` 1) with the card's `peakWeeklyKm` 44
 * (long 30 + quality 14).
 */
import type {
  VolumeReadinessConstraints,
  VolumeReadinessProfile,
} from '../../../packages/fitness/src/volume';

export const OWNER_PROFILE: VolumeReadinessProfile = Object.freeze({
  avgWeeklyKm4w: 20,
  longestRecentRunKm: 12,
});

export const OWNER_CONSTRAINTS: VolumeReadinessConstraints = Object.freeze({
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  maxLongRunKm: 30,
  peakWeeklyKm: 44,
  peakLongRunKm: 30,
  longRunStepKm: 1,
});

export const OWNER_WEEKS = 30;

export function profile(overrides: Partial<VolumeReadinessProfile> = {}): VolumeReadinessProfile {
  return { ...OWNER_PROFILE, ...overrides };
}

export function constraints(
  overrides: Partial<VolumeReadinessConstraints> = {},
): VolumeReadinessConstraints {
  return { ...OWNER_CONSTRAINTS, ...overrides };
}

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const nested of Object.values(value as Record<string, unknown>)) {
      deepFreeze(nested);
    }
    Object.freeze(value);
  }

  return value;
}

export function captureError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
}
