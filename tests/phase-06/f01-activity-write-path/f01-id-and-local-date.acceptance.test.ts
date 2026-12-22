/**
 * F01 — activity ids and local dates (AC-F01-4, AC-F01-5; REQ-F01-3, REQ-F01-4).
 *
 * Contract under test:
 * - `createActivityId(nowMs, randomBytes)` wraps the shared pure `createUlid`
 *   (no clock and no randomness read by the module) and propagates its
 *   `RangeError` **unchanged**.
 * - `deriveLocalDate(startTime, timeZone)` wraps the shared `toLocalDate`: the
 *   explicit IANA zone decides the date, day boundaries wrap in both directions
 *   and the process `TZ` never changes the answer. An unknown zone is a
 *   fail-closed `RangeError` (DR-75 item 6).
 *
 * `TZ` note: the suite never sets `process.env.TZ` (that would be
 * process-global and order dependent). Zone injection is proved by comparing
 * against `toLocalDate` with the same explicit zone and by crossing a UTC day
 * boundary, which a host-zone-based implementation cannot satisfy for all four
 * zones at once. The `TZ=UTC` re-run is recorded in the F01 test report as a
 * command-level check.
 */
import { createUlid, toLocalDate } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { createActivityId, deriveLocalDate } from '../../../apps/web/src/import/activity';
import { captureSyncThrow } from './f01-fixtures';

const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

/** Deterministic byte sources (the module must never draw its own randomness). */
const ZERO_BYTES = (count: number): Uint8Array => new Uint8Array(count);
const MAX_BYTES = (count: number): Uint8Array => new Uint8Array(count).fill(0xff);

describe('AC-F01-4 — createActivityId returns a canonical ULID', () => {
  it('builds the exact canonical ULID from the injected clock and byte source', () => {
    expect(createActivityId(0, ZERO_BYTES)).toBe('0'.repeat(26));
    expect(createActivityId(0, MAX_BYTES)).toBe(`${'0'.repeat(10)}${'Z'.repeat(16)}`);

    const nowMs = Date.UTC(2026, 11, 6, 10, 0, 0);
    const id = createActivityId(nowMs, ZERO_BYTES);
    expect(id).toBe(createUlid(nowMs, ZERO_BYTES));
    expect(id).toMatch(ULID_PATTERN);
    expect(id).toHaveLength(26);

    // The byte source is asked exactly once, for the contracted 10 bytes.
    const counts: number[] = [];
    const recordingSource = (count: number): Uint8Array => {
      counts.push(count);
      return new Uint8Array(count);
    };
    createActivityId(nowMs, recordingSource);
    expect(counts).toEqual([10]);
  });

  it('propagates createUlid RangeError unchanged for a bad clock or a short byte source', () => {
    for (const nowMs of [-1, 2 ** 48, 1.5, Number.NaN]) {
      const actual = captureSyncThrow(() => createActivityId(nowMs, ZERO_BYTES));
      const oracle = captureSyncThrow(() => createUlid(nowMs, ZERO_BYTES));

      expect(actual, `nowMs ${String(nowMs)}`).toBeInstanceOf(RangeError);
      expect((actual as RangeError).message, `nowMs ${String(nowMs)} message`).toBe(
        (oracle as RangeError).message,
      );
    }

    const shortBytes = (count: number): Uint8Array => new Uint8Array(count - 5);
    const actual = captureSyncThrow(() => createActivityId(0, shortBytes));
    const oracle = captureSyncThrow(() => createUlid(0, shortBytes));

    expect(actual).toBeInstanceOf(RangeError);
    expect((actual as RangeError).message).toBe((oracle as RangeError).message);
  });
});

describe('AC-F01-5 — deriveLocalDate maps a UTC instant to the injected zone', () => {
  it('returns the injected zone date for four zones and wraps the day in both directions', () => {
    // 20:30Z: already the next day in Jakarta, still the same day in New York/UTC.
    const lateEvening = '2026-12-06T20:30:00.000Z';
    expect(deriveLocalDate(lateEvening, 'Asia/Jakarta')).toBe('2026-12-07');
    expect(deriveLocalDate(lateEvening, 'America/New_York')).toBe('2026-12-06');
    expect(deriveLocalDate(lateEvening, 'UTC')).toBe('2026-12-06');
    expect(deriveLocalDate(lateEvening, 'Asia/Kolkata')).toBe('2026-12-07');

    // 02:00Z: still the previous day in Los Angeles.
    expect(deriveLocalDate('2026-12-06T02:00:00.000Z', 'America/Los_Angeles')).toBe('2026-12-05');

    // 23:30Z: 30 minutes before the UTC boundary, already the next day in Jakarta.
    expect(deriveLocalDate('2026-12-06T23:30:00.000Z', 'Asia/Jakarta')).toBe('2026-12-07');

    // The injected zone decides: the answer is the shared `toLocalDate` answer,
    // never the host zone's answer (the host zone cannot satisfy all four above).
    for (const timeZone of ['Asia/Jakarta', 'America/New_York', 'America/Los_Angeles', 'UTC']) {
      expect(deriveLocalDate(lateEvening, timeZone), timeZone).toBe(
        toLocalDate(lateEvening, timeZone),
      );
    }
  });

  it('throws RangeError for an unknown, empty or malformed zone', () => {
    for (const timeZone of ['Mars/Olympus_Mons', '', '   ', 'not a zone', '+07:00']) {
      const thrown = captureSyncThrow(() => deriveLocalDate('2026-12-06T20:30:00.000Z', timeZone));
      expect(thrown, `zone ${JSON.stringify(timeZone)}`).toBeInstanceOf(RangeError);
    }

    // Fail-closed on an instant that is not a stored UTC instant either.
    expect(captureSyncThrow(() => deriveLocalDate('2026-12-06 20:30', 'UTC'))).toBeInstanceOf(
      RangeError,
    );
  });
});
