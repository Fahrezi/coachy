import { formatPace as formatPaceFromShared, toLocalDate } from '@coach/shared';

/**
 * The Phase 9 display formatters (REQ-F01-8).
 *
 * Pace and local dates delegate to the shared `@coach/shared` helpers verbatim (`formatPace`,
 * `toLocalDate`); distance and plain numbers are formatted here because the shared units barrel
 * exposes no distance formatter. Every formatter returns a text placeholder (`—`) instead of
 * throwing on bad input, so a malformed record never crashes a screen.
 */
const METERS_PER_KILOMETER = 1000;
const METERS_PER_MILE = 1609.344;
const UNKNOWN_VALUE = '—';

export type DistanceUnits = 'metric' | 'imperial';

export function formatNumber(value: number, maximumFractionDigits = 1): string {
  if (!Number.isFinite(value)) {
    return UNKNOWN_VALUE;
  }

  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatDistanceKm(distanceM: number, units: DistanceUnits = 'metric'): string {
  if (!Number.isFinite(distanceM) || distanceM < 0) {
    return UNKNOWN_VALUE;
  }

  if (units === 'imperial') {
    return `${formatNumber(distanceM / METERS_PER_MILE, 1)} mi`;
  }

  return `${formatNumber(distanceM / METERS_PER_KILOMETER, 1)} km`;
}

export function formatPace(secPerKm: number): string {
  try {
    return formatPaceFromShared(secPerKm);
  } catch {
    return UNKNOWN_VALUE;
  }
}

export function formatLocalDate(instant: string, timeZone: string): string {
  try {
    return toLocalDate(instant, timeZone);
  } catch {
    return UNKNOWN_VALUE;
  }
}
