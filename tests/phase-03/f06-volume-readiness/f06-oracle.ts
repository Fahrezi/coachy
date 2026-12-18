/**
 * F06 QA oracle and deterministic PRNG (no ambient randomness, no clock).
 *
 * `referenceVolumeReadiness` re-derives the card contract (REQ-F06-3..6)
 * independently of `volume.ts`:
 *   weeksNeededVolume = peakWeeklyKm <= avgWeeklyKm4w
 *     ? 0 : ceil(ln(peakWeeklyKm / avgWeeklyKm4w) / ln(1 + pct / 100))
 *   weeksNeededLongRun = peakLongRunKm <= longestRecentRunKm
 *     ? 0 : ceil((peakLongRunKm - longestRecentRunKm) / stepKm)
 *   share = round(peakLongRunKm / peakWeeklyKm, 3) (half-up)
 *   flag = share > allowLongRunShareAbove (strict)
 *   missing = max(0, need - weeksAvailable); missingWeeks = max of the two
 */
import type {
  VolumeReadiness,
  VolumeReadinessConstraints,
  VolumeReadinessProfile,
} from '../../../packages/fitness/src/volume';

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

export function referenceVolumeReadiness(
  profile: VolumeReadinessProfile,
  templateConstraints: VolumeReadinessConstraints,
  weeksAvailable: number,
): VolumeReadiness {
  const { avgWeeklyKm4w, longestRecentRunKm } = profile;
  const {
    maxWeeklyIncreasePct,
    allowLongRunShareAbove,
    peakWeeklyKm,
    peakLongRunKm,
    longRunStepKm,
  } = templateConstraints;

  const weeksNeededVolume =
    peakWeeklyKm <= avgWeeklyKm4w
      ? 0
      : Math.ceil(
          Math.log(peakWeeklyKm / avgWeeklyKm4w) / Math.log(1 + maxWeeklyIncreasePct / 100),
        );
  const weeksNeededLongRun =
    peakLongRunKm <= longestRecentRunKm
      ? 0
      : Math.ceil((peakLongRunKm - longestRecentRunKm) / longRunStepKm);

  const volumeReady = weeksNeededVolume <= weeksAvailable;
  const longRunReady = weeksNeededLongRun <= weeksAvailable;
  const volumeMissingWeeks = Math.max(0, weeksNeededVolume - weeksAvailable);
  const longRunMissingWeeks = Math.max(0, weeksNeededLongRun - weeksAvailable);
  const peakLongRunShare = Math.floor((peakLongRunKm / peakWeeklyKm) * 1000 + 0.5) / 1000;
  const longRunShareExceedsLimit = peakLongRunShare > allowLongRunShareAbove;

  return {
    ready: volumeReady && longRunReady,
    volumeReady,
    longRunReady,
    weeksNeededVolume,
    weeksNeededLongRun,
    volumeMissingWeeks,
    longRunMissingWeeks,
    missingWeeks: Math.max(volumeMissingWeeks, longRunMissingWeeks),
    peakLongRunShare,
    longRunShareExceedsLimit,
    longRunRampAllowed: longRunShareExceedsLimit,
  };
}
