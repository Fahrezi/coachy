/**
 * F04 QA oracle — independent §3.2 recomputation and an independent selection
 * reference.
 *
 * Written from the feature card and `COACH_APP_BUILD_PLAN_V2.md` §3.2 / DR-38
 * item 5, never from `packages/fitness/src/baseline.ts`:
 *
 *   t    = time_s / 60                                          (minutes)
 *   v    = distance_m / t                                       (m per minute)
 *   vo2  = -4.60 + 0.182258*v + 0.000104*v^2
 *   pct  = 0.8 + 0.1894393*exp(-0.012778*t) + 0.2989558*exp(-0.1932605*t)
 *   VDOT = vo2 / pct                                            (unrounded)
 *
 * `referenceSelect` implements REQ-F04-2 items 1-6 literally: candidates are
 * `allOut === true` results in the inclusive 56-day window, the winner is the
 * highest VDOT (tie: later date, then earlier index); with no candidate the
 * fallback is the most recent result of any kind (tie: higher VDOT, then
 * earlier index); results dated after `now` are ignored; an empty input (or an
 * all-future input) is `null`.
 */

export interface ResultLike {
  distance_m: number;
  time_s: number;
  date: string;
  allOut: boolean;
}

export type Confidence = 'measured' | 'stale';

export interface ReferenceSelection {
  index: number;
  confidence: Confidence;
  vdot: number;
}

/** Appendix C tolerance for VDOT rows. */
export const VDOT_TOLERANCE = 0.05;

/** The 8-week baseline window from `FITNESS_CONFIG` (REQ-F04-2 item 1). */
export const WINDOW_DAYS = 8 * 7;

export function referenceVdot(distance_m: number, time_s: number): number {
  const minutes = time_s / 60;
  const velocity = distance_m / minutes;
  const vo2 = -4.6 + 0.182258 * velocity + 0.000104 * velocity * velocity;
  const pct =
    0.8 + 0.1894393 * Math.exp(-0.012778 * minutes) + 0.2989558 * Math.exp(-0.1932605 * minutes);

  return vo2 / pct;
}

/** Day number of a valid `YYYY-MM-DD` calendar date (test-side, fixed inputs only). */
export function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);

  return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** `YYYY-MM-DD` of a UTC day number (test-side fixture builder). */
export function dateOfDayNumber(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

export function referenceSelect(
  results: readonly ResultLike[],
  now: string,
): ReferenceSelection | null {
  const nowDay = dayNumber(now);
  const windowStart = nowDay - WINDOW_DAYS;

  let candidate: ReferenceSelection | null = null;
  for (let index = 0; index < results.length; index += 1) {
    const result = results[index];
    const day = dayNumber(result.date);

    if (result.allOut !== true || day < windowStart || day > nowDay) {
      continue;
    }

    const vdot = referenceVdot(result.distance_m, result.time_s);
    if (candidate === null) {
      candidate = { index, confidence: 'measured', vdot };
      continue;
    }

    const candidateDay = dayNumber(results[candidate.index].date);
    const wins =
      vdot > candidate.vdot ||
      (vdot === candidate.vdot &&
        (day > candidateDay || (day === candidateDay && index < candidate.index)));

    if (wins) {
      candidate = { index, confidence: 'measured', vdot };
    }
  }

  if (candidate !== null) {
    return candidate;
  }

  let fallback: ReferenceSelection | null = null;
  for (let index = 0; index < results.length; index += 1) {
    const result = results[index];
    const day = dayNumber(result.date);

    if (day > nowDay) {
      continue;
    }

    const vdot = referenceVdot(result.distance_m, result.time_s);
    if (fallback === null) {
      fallback = { index, confidence: 'stale', vdot };
      continue;
    }

    const fallbackDay = dayNumber(results[fallback.index].date);
    const wins =
      day > fallbackDay ||
      (day === fallbackDay &&
        (vdot > fallback.vdot || (vdot === fallback.vdot && index < fallback.index)));

    if (wins) {
      fallback = { index, confidence: 'stale', vdot };
    }
  }

  return fallback;
}

/** Deterministic 32-bit PRNG (seeded; no ambient randomness). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
