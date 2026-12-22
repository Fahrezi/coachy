import type { Activity } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import {
  DUPLICATE_DISTANCE_TOLERANCE_RATIO,
  DUPLICATE_START_TOLERANCE_S,
  findDuplicate,
  sha256Hex,
} from './duplicates';

const DIGEST_A = 'a'.repeat(64);
const DIGEST_B = 'b'.repeat(64);
const EARLIEST_ID = '01JQ0Z9W3M4N5P6Q7R8S9T0V1X';
const LATER_ID = '01JQ0Z9W3M4N5P6Q7R8S9T0V1Y';
const THIRD_ID = '01JQ0Z9W3M4N5P6Q7R8S9T0V1Z';
const NOW = '2026-03-01T08:00:00.000Z';

function activity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: EARLIEST_ID,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    source: 'fit',
    startTime: '2026-03-01T06:15:00.000Z',
    localDate: '2026-03-01',
    distanceM: 10_000,
    movingTimeS: 3_000,
    avgHr: 148,
    maxHr: 171,
    cadence: 176,
    elevationGainM: 84,
    rpe: 6,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: DIGEST_A,
    laps: [],
    ...overrides,
  };
}

const candidate = {
  fileSha256: null as string | null,
  startTime: '2026-03-01T06:15:00.000Z',
  distanceM: 10_000,
};

describe('sha256Hex', () => {
  it('matches the published empty and "abc" vectors', async () => {
    expect(await sha256Hex(new Uint8Array())).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(await sha256Hex(new TextEncoder().encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('hashes a 1 MiB buffer to the independent node:crypto digest', async () => {
    // Known answer computed with `node:crypto` (`createHash('sha256')`), not by this module.
    expect(await sha256Hex(new Uint8Array(1024 * 1024))).toBe(
      '30e14955ebf1352266dc2ff8067e68104607e750abb9d3b36582b8af909fcb58',
    );
  });

  it('returns lowercase 64-character hex for arbitrary bytes', async () => {
    const digest = await sha256Hex(Uint8Array.from([0, 1, 254, 255]));

    expect(digest).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('findDuplicate', () => {
  it('refuses the same file by digest, whatever the start time', () => {
    const existing = activity({ startTime: '2025-01-01T00:00:00.000Z', distanceM: 42_195 });

    expect(findDuplicate({ ...candidate, fileSha256: DIGEST_A }, [existing])).toStrictEqual({
      duplicate: true,
      rule: 'file-sha256',
      matchedId: EARLIEST_ID,
    });
  });

  it('prefers the file-digest rule when both rules would match', () => {
    const existing = activity({ id: LATER_ID, fileSha256: DIGEST_B });

    expect(findDuplicate({ ...candidate, fileSha256: DIGEST_B }, [existing])).toMatchObject({
      rule: 'file-sha256',
      matchedId: LATER_ID,
    });
  });

  it('matches the same run again by start time and distance', () => {
    const existing = activity({
      fileSha256: null,
      startTime: '2026-03-01T06:20:00.000Z',
      distanceM: 10_400,
    });

    expect(findDuplicate(candidate, [existing])).toStrictEqual({
      duplicate: true,
      rule: 'start-time-distance',
      matchedId: EARLIEST_ID,
    });
  });

  it('accepts the tolerance boundaries and rejects one step outside them', () => {
    const toleranceMs = DUPLICATE_START_TOLERANCE_S * 1000;

    const exactlyOnTime = activity({ fileSha256: null });
    const atEdge = '2026-03-01T06:20:00.000Z';
    expect(findDuplicate({ ...candidate, startTime: atEdge }, [exactlyOnTime]).duplicate).toBe(
      true,
    );

    const justOutside = '2026-03-01T06:20:01.000Z';
    expect(findDuplicate({ ...candidate, startTime: justOutside }, [exactlyOnTime]).duplicate).toBe(
      false,
    );
    expect(Date.parse(justOutside) - Date.parse(candidate.startTime)).toBe(toleranceMs + 1000);

    // Distance: 5 % of the larger distance (10 526 m) is the last duplicate; 10 527 m is not.
    const base = activity({ fileSha256: null, distanceM: 10_000 });
    const ratio = DUPLICATE_DISTANCE_TOLERANCE_RATIO;
    expect(ratio).toBe(0.05);
    expect(findDuplicate({ ...candidate, distanceM: 10_526 }, [base]).duplicate).toBe(true);
    expect(findDuplicate({ ...candidate, distanceM: 10_527 }, [base]).duplicate).toBe(false);
  });

  it('never matches a null digest, and never matches a null existing digest', () => {
    const withDigest = activity({ startTime: '2024-06-01T00:00:00.000Z', distanceM: 5_000 });
    expect(findDuplicate({ ...candidate, fileSha256: null }, [withDigest]).duplicate).toBe(false);

    const withoutDigest = activity({ fileSha256: null, startTime: '2024-06-01T00:00:00.000Z' });
    expect(findDuplicate({ ...candidate, fileSha256: DIGEST_A }, [withoutDigest]).duplicate).toBe(
      false,
    );
  });

  it('reports no duplicate for an empty store', () => {
    expect(findDuplicate(candidate, [])).toStrictEqual({
      duplicate: false,
      rule: null,
      matchedId: null,
    });
  });

  it('breaks ties by earliest start time, then lowest id', () => {
    const later = activity({ id: LATER_ID, startTime: '2026-03-01T06:16:00.000Z' });
    const earlier = activity({ id: THIRD_ID, startTime: '2026-03-01T06:14:30.000Z' });
    expect(findDuplicate(candidate, [later, earlier]).matchedId).toBe(THIRD_ID);
    expect(findDuplicate(candidate, [earlier, later]).matchedId).toBe(THIRD_ID);

    const tieHigh = activity({ id: LATER_ID });
    const tieLow = activity({ id: EARLIEST_ID });
    expect(findDuplicate(candidate, [tieHigh, tieLow]).matchedId).toBe(EARLIEST_ID);
  });

  it('never mutates the existing activities', () => {
    const first = activity({ id: THIRD_ID, startTime: '2026-03-01T06:14:30.000Z' });
    const second = activity({ id: LATER_ID, startTime: '2026-03-01T06:16:00.000Z' });
    const existing = [first, second];
    const snapshot = structuredClone(existing);

    findDuplicate(candidate, existing);

    expect(existing).toStrictEqual(snapshot);
  });
});
