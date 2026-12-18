/**
 * QA type-level probe for AC-F06-8 / REQ-F06-1 / REQ-F06-10 (compiled by
 * `f06-package-contract.test.mjs` with `tsc --strict --noEmit`).
 *
 * Only the barrel is imported, so a missing `export { volumeReadiness }` or any
 * of the three `export type` lines makes this file fail to compile. The
 * structural profile admits a real `FitnessProfile`-shaped object with extra
 * fields without a cast, all eleven result fields carry the contracted types,
 * and the function takes three arguments.
 */
import type {
  VolumeReadiness,
  VolumeReadinessConstraints,
  VolumeReadinessProfile,
} from '../../../../packages/fitness/src/index';
import { volumeReadiness } from '../../../../packages/fitness/src/index';

const profile: VolumeReadinessProfile = { avgWeeklyKm4w: 20, longestRecentRunKm: 12 };

// A real FitnessProfile-shaped object with extra fields is assignable without a cast.
const fitnessProfileLike = {
  avgWeeklyKm4w: 20,
  longestRecentRunKm: 12,
  runsPerWeek: 2,
  runDays: ['sat', 'sun'],
  strengthDays: ['mon', 'wed', 'thu'],
  experienceMonths: 7,
};
const profileFromFitnessLike: VolumeReadinessProfile = fitnessProfileLike;

const constraints: VolumeReadinessConstraints = {
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  maxLongRunKm: 30,
  peakWeeklyKm: 44,
  peakLongRunKm: 30,
  longRunStepKm: 1,
};

const result: VolumeReadiness = volumeReadiness(profile, constraints, 30);
const resultFromFitnessLike: VolumeReadiness = volumeReadiness(
  profileFromFitnessLike,
  constraints,
  8,
);

const ready: boolean = result.ready;
const volumeReady: boolean = result.volumeReady;
const longRunReady: boolean = result.longRunReady;
const weeksNeededVolume: number = result.weeksNeededVolume;
const weeksNeededLongRun: number = result.weeksNeededLongRun;
const volumeMissingWeeks: number = result.volumeMissingWeeks;
const longRunMissingWeeks: number = result.longRunMissingWeeks;
const missingWeeks: number = result.missingWeeks;
const peakLongRunShare: number = result.peakLongRunShare;
const longRunShareExceedsLimit: boolean = result.longRunShareExceedsLimit;
const longRunRampAllowed: boolean = result.longRunRampAllowed;

const resultKeys: ReadonlyArray<keyof VolumeReadiness> = [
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
];

export {
  constraints,
  longRunMissingWeeks,
  longRunRampAllowed,
  longRunReady,
  longRunShareExceedsLimit,
  missingWeeks,
  peakLongRunShare,
  profile,
  ready,
  result,
  resultFromFitnessLike,
  resultKeys,
  volumeMissingWeeks,
  volumeReady,
  weeksNeededLongRun,
  weeksNeededVolume,
};
