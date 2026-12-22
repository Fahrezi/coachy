/**
 * F01 — duplicate detection (AC-F01-7; REQ-F01-6, DR-75 item 2).
 *
 * Contract under test (recorded PM default, DR-75 item 2 — pinned as the
 * recorded contract, never as a permanent spec guarantee):
 * - `'file-sha256'` when a non-null candidate digest equals an existing non-null
 *   digest; that rule wins over the similarity rule.
 * - `'start-time-distance'` when `|Δstart| <= 300 s` **and** `|Δdistance| <= 5 %`
 *   of the larger distance; both bounds are inclusive.
 * - Ties resolve to the existing activity with the earliest `startTime`, then the
 *   lowest `id` (deterministic).
 * - Inputs are never mutated.
 */
import { describe, expect, it } from 'vitest';

import {
  DUPLICATE_DISTANCE_TOLERANCE_RATIO,
  DUPLICATE_START_TOLERANCE_S,
  findDuplicate,
} from '../../../apps/web/src/import/duplicates';
import {
  HIGHER_ID,
  LOWER_ID,
  makeActivity,
  OTHER_SHA256,
  SHA256_ABC,
  SHA256_EMPTY,
} from './f01-fixtures';

const BASE_START = '2026-12-06T05:30:00.000Z';
const BASE_DISTANCE = 10_000;

/** The digest-hit fixture id; distinct from the shared fixture ids. */
const FIXED_DIGEST_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAX';

/** The candidate shape `findDuplicate` takes (no id, no envelope). */
function makeCandidate(
  overrides: Partial<{ fileSha256: string | null; startTime: string; distanceM: number }> = {},
): { fileSha256: string | null; startTime: string; distanceM: number } {
  return {
    fileSha256: null,
    startTime: BASE_START,
    distanceM: BASE_DISTANCE,
    ...overrides,
  };
}

/** An ISO instant `offsetSeconds` away from the base start time. */
function shiftStart(offsetSeconds: number): string {
  return new Date(Date.parse(BASE_START) + offsetSeconds * 1000).toISOString();
}

describe('AC-F01-7 — the file-digest rule', () => {
  it('matches an equal non-null digest and lets that rule win over a similarity hit', () => {
    const byDigest = makeActivity({ id: FIXED_DIGEST_ID, fileSha256: SHA256_ABC });
    const candidate = makeCandidate({ fileSha256: SHA256_ABC, startTime: shiftStart(86_400) });

    expect(findDuplicate(candidate, [byDigest])).toEqual({
      duplicate: true,
      rule: 'file-sha256',
      matchedId: FIXED_DIGEST_ID,
    });

    // A second activity matches by start time and distance; the digest still decides.
    const sameDigestFarAway = makeActivity({
      id: HIGHER_ID,
      fileSha256: SHA256_ABC,
      startTime: shiftStart(3 * 86_400),
      distanceM: 42_000,
    });
    const similarButDifferentFile = makeActivity({
      id: LOWER_ID,
      fileSha256: SHA256_EMPTY,
      startTime: BASE_START,
      distanceM: BASE_DISTANCE,
    });

    expect(
      findDuplicate(makeCandidate({ fileSha256: SHA256_ABC }), [
        similarButDifferentFile,
        sameDigestFarAway,
      ]),
    ).toEqual({ duplicate: true, rule: 'file-sha256', matchedId: HIGHER_ID });

    // The tie-break rule (REQ-F01-6) holds inside the digest rule as well: earliest
    // startTime first, then the lowest id, independent of input order.
    const digestEarlier = makeActivity({
      id: HIGHER_ID,
      fileSha256: SHA256_ABC,
      startTime: shiftStart(-60),
    });
    const digestLater = makeActivity({
      id: LOWER_ID,
      fileSha256: SHA256_ABC,
      startTime: shiftStart(60),
    });
    for (const order of [
      [digestLater, digestEarlier],
      [digestEarlier, digestLater],
    ]) {
      expect(findDuplicate(makeCandidate({ fileSha256: SHA256_ABC }), order)).toEqual({
        duplicate: true,
        rule: 'file-sha256',
        matchedId: HIGHER_ID,
      });
    }

    const digestTieHigh = makeActivity({
      id: HIGHER_ID,
      fileSha256: SHA256_ABC,
      startTime: BASE_START,
    });
    const digestTieLow = makeActivity({
      id: LOWER_ID,
      fileSha256: SHA256_ABC,
      startTime: BASE_START,
    });
    expect(
      findDuplicate(makeCandidate({ fileSha256: SHA256_ABC }), [digestTieHigh, digestTieLow])
        .matchedId,
    ).toBe(LOWER_ID);
    expect(
      findDuplicate(makeCandidate({ fileSha256: SHA256_ABC }), [digestTieLow, digestTieHigh])
        .matchedId,
    ).toBe(LOWER_ID);
  });

  it('never matches a null digest by digest, and still falls through to the similarity rule', () => {
    const first = makeActivity({
      id: LOWER_ID,
      fileSha256: null,
      startTime: shiftStart(-90_000),
      distanceM: 42_000,
    });
    const second = makeActivity({
      id: HIGHER_ID,
      fileSha256: null,
      startTime: shiftStart(200_000),
      distanceM: 5_000,
    });

    expect(
      findDuplicate(
        makeCandidate({ fileSha256: null, startTime: BASE_START, distanceM: BASE_DISTANCE }),
        [first, second],
      ),
    ).toEqual({ duplicate: false, rule: null, matchedId: null });

    // A null candidate digest with a close start/distance is a similarity hit.
    expect(
      findDuplicate(
        makeCandidate({
          fileSha256: null,
          startTime: second.startTime,
          distanceM: second.distanceM,
        }),
        [first, second],
      ),
    ).toEqual({ duplicate: true, rule: 'start-time-distance', matchedId: HIGHER_ID });

    // …and a null candidate digest never equals an existing non-null digest.
    const withDigest = makeActivity({
      id: HIGHER_ID,
      fileSha256: OTHER_SHA256,
      startTime: shiftStart(86_400),
      distanceM: 42_000,
    });
    expect(findDuplicate(makeCandidate({ fileSha256: null }), [withDigest])).toEqual({
      duplicate: false,
      rule: null,
      matchedId: null,
    });
  });
});

describe('AC-F01-7 — the start-time tolerance is ±300 s, inclusive', () => {
  it('treats ±300 s as a duplicate and ±301 s as distinct', () => {
    expect(DUPLICATE_START_TOLERANCE_S).toBe(300);

    const existing = makeActivity({
      id: FIXED_DIGEST_ID,
      startTime: BASE_START,
      distanceM: BASE_DISTANCE,
    });

    for (const offset of [0, 300, -300, 299, -299]) {
      expect(
        findDuplicate(makeCandidate({ startTime: shiftStart(offset) }), [existing]),
        `offset ${offset}s must be a duplicate`,
      ).toEqual({ duplicate: true, rule: 'start-time-distance', matchedId: FIXED_DIGEST_ID });
    }

    for (const offset of [301, -301, 600, 86_400]) {
      expect(
        findDuplicate(makeCandidate({ startTime: shiftStart(offset) }), [existing]),
        `offset ${offset}s must not be a duplicate`,
      ).toEqual({ duplicate: false, rule: null, matchedId: null });
    }
  });
});

describe('AC-F01-7 — the distance tolerance is 5 % of the larger distance, inclusive', () => {
  it('treats exactly 5 % as a duplicate and just outside it as distinct', () => {
    expect(DUPLICATE_DISTANCE_TOLERANCE_RATIO).toBe(0.05);

    const hit = (existingDistanceM: number, candidateDistanceM: number): boolean =>
      findDuplicate(makeCandidate({ distanceM: candidateDistanceM }), [
        makeActivity({ id: FIXED_DIGEST_ID, distanceM: existingDistanceM }),
      ]).duplicate;

    // Exactly 5 % of the larger distance (larger = 10 000, Δ = 500).
    expect(hit(9_500, 10_000)).toBe(true);
    expect(hit(10_000, 9_500)).toBe(true);
    // Just outside (larger = 10 001, 5 % = 500.05, Δ = 501).
    expect(hit(9_500, 10_001)).toBe(false);
    expect(hit(10_001, 9_500)).toBe(false);
    // Well inside.
    expect(hit(10_000, 10_500)).toBe(true);
    // Just outside on the other side (larger = 10 600, 5 % = 530, Δ = 600).
    expect(hit(10_000, 10_600)).toBe(false);
    // Identical distance.
    expect(hit(BASE_DISTANCE, BASE_DISTANCE)).toBe(true);
    // A big distance difference is never a duplicate even with an identical start.
    expect(hit(5_000, 42_000)).toBe(false);
  });
});

describe('AC-F01-7 — the empty list and unrelated activities', () => {
  it('reports no duplicate for an empty list or for far-away activities', () => {
    expect(findDuplicate(makeCandidate(), [])).toEqual({
      duplicate: false,
      rule: null,
      matchedId: null,
    });

    const unrelated = [
      makeActivity({ id: LOWER_ID, startTime: shiftStart(-7 * 86_400), distanceM: 5_000 }),
      makeActivity({ id: HIGHER_ID, startTime: shiftStart(9 * 86_400), distanceM: 21_000 }),
      makeActivity({ id: FIXED_DIGEST_ID, startTime: shiftStart(86_400), distanceM: 3_000 }),
    ];

    expect(findDuplicate(makeCandidate({ fileSha256: SHA256_ABC }), unrelated)).toEqual({
      duplicate: false,
      rule: null,
      matchedId: null,
    });
  });
});

describe('AC-F01-7 — deterministic tie-break', () => {
  it('picks the earliest startTime, then the lowest id', () => {
    // The earlier start carries the higher id, so startTime must dominate.
    const earlier = makeActivity({ id: HIGHER_ID, startTime: shiftStart(-250) });
    const later = makeActivity({ id: LOWER_ID, startTime: shiftStart(250) });

    expect(findDuplicate(makeCandidate(), [later, earlier])).toEqual({
      duplicate: true,
      rule: 'start-time-distance',
      matchedId: HIGHER_ID,
    });
    expect(findDuplicate(makeCandidate(), [earlier, later])).toEqual({
      duplicate: true,
      rule: 'start-time-distance',
      matchedId: HIGHER_ID,
    });

    // Equal start times: the lowest id wins, in either input order.
    const lowId = makeActivity({ id: LOWER_ID, startTime: BASE_START });
    const highId = makeActivity({ id: HIGHER_ID, startTime: BASE_START });

    expect(findDuplicate(makeCandidate(), [highId, lowId]).matchedId).toBe(LOWER_ID);
    expect(findDuplicate(makeCandidate(), [lowId, highId]).matchedId).toBe(LOWER_ID);
  });
});

describe('AC-F01-7 — findDuplicate never mutates its inputs', () => {
  it('leaves the candidate and the existing activities byte-identical', () => {
    const candidate = Object.freeze(makeCandidate({ fileSha256: SHA256_ABC }));
    const existing = Object.freeze([
      Object.freeze(
        makeActivity({ id: LOWER_ID, fileSha256: SHA256_EMPTY, startTime: shiftStart(-100) }),
      ),
      Object.freeze(makeActivity({ id: HIGHER_ID, fileSha256: SHA256_ABC })),
    ]);
    const before = JSON.stringify({ candidate, existing });

    const decision = findDuplicate(candidate, existing);

    expect(decision).toEqual({ duplicate: true, rule: 'file-sha256', matchedId: HIGHER_ID });
    expect(JSON.stringify({ candidate, existing })).toBe(before);
  });
});
