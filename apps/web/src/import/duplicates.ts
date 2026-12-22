import type { Activity } from '@coach/shared';

/**
 * Duplicate detection for activity import (build plan Phase 7 prompt: "Duplicate detection: sha256
 * of the file plus (start time, distance) similarity check"; REQ-F01-5, REQ-F01-6).
 *
 * Two rules, checked in order:
 *  1. `file-sha256` — the candidate's non-null digest equals an existing file's digest (the same
 *     file imported twice).
 *  2. `start-time-distance` — the start times are within `±300 s` **and** the distances within
 *     `5 %` of the larger distance (a re-export or a re-recording of the same run).
 *
 * The module is pure apart from `sha256Hex`, which is the only `crypto.subtle` call site in
 * `apps/web`. Nothing is logged, nothing is sent anywhere and no input is mutated.
 */

/** Start-time tolerance of the similarity rule, in seconds (DR-75 item 2). */
export const DUPLICATE_START_TOLERANCE_S = 300;

/** Distance tolerance of the similarity rule, as a ratio of the larger distance (DR-75 item 2). */
export const DUPLICATE_DISTANCE_TOLERANCE_RATIO = 0.05;

const MS_PER_SECOND = 1000;

/** The rule that refused an import; `null` when the candidate is new. */
export type DuplicateRule = 'file-sha256' | 'start-time-distance';

/** What the import flow needs to refuse a duplicate and say why. */
export interface DuplicateResult {
  readonly duplicate: boolean;
  readonly rule: DuplicateRule | null;
  readonly matchedId: string | null;
}

/** The only fields the duplicate rules read from a candidate draft. */
export interface DuplicateCandidate {
  readonly fileSha256: string | null;
  readonly startTime: string;
  readonly distanceM: number;
}

const NO_DUPLICATE: DuplicateResult = Object.freeze({
  duplicate: false,
  rule: null,
  matchedId: null,
});

/**
 * The lowercase 64-hex SHA-256 digest of `bytes` (REQ-F01-5).
 *
 * Uses `crypto.subtle.digest`, which needs a secure context (localhost and HTTPS both qualify);
 * there is deliberately no fallback — a context without WebCrypto is a programming error, not a
 * reason to weaken the duplicate rule.
 */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle === undefined) {
    throw new Error('sha256Hex: crypto.subtle is unavailable (a secure context is required)');
  }

  // `Uint8Array` may be a view over a `SharedArrayBuffer`, which `SubtleCrypto.digest` does not
  // accept as `BufferSource`; an owned copy also pins exactly the bytes handed in. The import cap
  // (10 MB) bounds the copy.
  const digest = await subtle.digest('SHA-256', Uint8Array.from(bytes));

  let hex = '';
  for (const byte of new Uint8Array(digest)) {
    hex += byte.toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Decide whether `candidate` repeats one of `existing` (REQ-F01-6).
 *
 * The file-digest rule wins over the similarity rule. Within the matching rule, ties resolve to the
 * existing activity with the earliest `startTime`, then the lowest `id`, so the answer is
 * deterministic for any input order. An unparseable start time simply cannot match on similarity.
 */
export function findDuplicate(
  candidate: DuplicateCandidate,
  existing: readonly Activity[],
): DuplicateResult {
  const digest = candidate.fileSha256;
  if (digest !== null) {
    const digestMatch = earliest(
      existing.filter((activity) => activity.fileSha256 !== null && activity.fileSha256 === digest),
    );
    if (digestMatch !== null) {
      return { duplicate: true, rule: 'file-sha256', matchedId: digestMatch.id };
    }
  }

  const candidateMs = parseStartMs(candidate.startTime);
  if (candidateMs === null) {
    return NO_DUPLICATE;
  }

  const similarityMatch = earliest(
    existing.filter((activity) => isSimilar(candidate, candidateMs, activity)),
  );

  if (similarityMatch === null) {
    return NO_DUPLICATE;
  }

  return { duplicate: true, rule: 'start-time-distance', matchedId: similarityMatch.id };
}

/** `±300 s` on the start time **and** `±5 %` of the larger distance on the distance. */
function isSimilar(
  candidate: DuplicateCandidate,
  candidateMs: number,
  activity: Activity,
): boolean {
  const activityMs = parseStartMs(activity.startTime);
  if (activityMs === null) {
    return false;
  }

  if (Math.abs(activityMs - candidateMs) > DUPLICATE_START_TOLERANCE_S * MS_PER_SECOND) {
    return false;
  }

  const largerDistance = Math.max(activity.distanceM, candidate.distanceM);
  const distanceDelta = Math.abs(activity.distanceM - candidate.distanceM);
  return distanceDelta <= largerDistance * DUPLICATE_DISTANCE_TOLERANCE_RATIO;
}

function parseStartMs(startTime: string): number | null {
  const ms = Date.parse(startTime);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * The earliest-starting activity, lowest `id` on a tie. Returns `null` for an empty list and never
 * reorders the input (a copy is scanned, not sorted in place).
 */
function earliest(activities: readonly Activity[]): Activity | null {
  let best: Activity | null = null;

  for (const activity of activities) {
    if (best === null || isBefore(activity, best)) {
      best = activity;
    }
  }

  return best;
}

function isBefore(left: Activity, right: Activity): boolean {
  const leftMs = parseStartMs(left.startTime);
  const rightMs = parseStartMs(right.startTime);

  if (leftMs !== null && rightMs !== null && leftMs !== rightMs) {
    return leftMs < rightMs;
  }

  return left.id < right.id;
}
