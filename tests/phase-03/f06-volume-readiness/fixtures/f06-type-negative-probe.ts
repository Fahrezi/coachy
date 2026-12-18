import type {
  VolumeReadinessConstraints,
  VolumeReadinessProfile,
} from '../../../../packages/fitness/src/index';
import { volumeReadiness } from '../../../../packages/fitness/src/index';

/**
 * QA negative control for the F06 barrel/type probe (compiled by
 * `f06-package-contract.test.mjs`, which REQUIRES this file to fail).
 *
 * The contracted signature takes three arguments (`profile`,
 * `templateConstraints`, `weeksAvailable`) and `avgWeeklyKm4w` is a number, so
 * a clean `tsc` exit here would mean the positive probe is not actually
 * compiled.
 */
const profile: VolumeReadinessProfile = { avgWeeklyKm4w: 20, longestRecentRunKm: 12 };
const constraints: VolumeReadinessConstraints = {
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  maxLongRunKm: 30,
  peakWeeklyKm: 44,
  peakLongRunKm: 30,
  longRunStepKm: 1,
};

export const missingWeeks = volumeReadiness(profile, constraints);
export const badProfile: VolumeReadinessProfile = { avgWeeklyKm4w: '20', longestRecentRunKm: 12 };
