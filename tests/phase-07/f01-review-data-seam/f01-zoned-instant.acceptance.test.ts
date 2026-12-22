/**
 * F01 — `zonedInstantFromLocalDate` (AC-F01-4; REQ-F01-4; DR-87).
 *
 * Contract under test (card §Interface Contract, DR-87):
 * - `zonedInstantFromLocalDate(date: LocalDate, time: '00:00' | '12:00',
 *   timeZone: string) => string` is pure and converts through `Intl` in two passes,
 *   so a session's local midnight and local noon become one unambiguous instant;
 * - `RangeError` on an invalid date or an unknown zone;
 * - no clock read (`Date.now()`) and no host-`TZ` dependency: every zone here is an
 *   argument, and the expectation is an absolute epoch millisecond value.
 *
 * The expected instants are written independently of the implementation (fixed
 * offsets: Jakarta UTC+7, Kathmandu UTC+5:45, UTC, New York EST/EDT), so a wrong
 * `Intl` pass order cannot hide behind the module's own arithmetic.
 *
 * Determinism: no network, no `Date.now()`, no IndexedDB (DR-85).
 */
import { describe, expect, it } from 'vitest';

import { zonedInstantFromLocalDate } from '../../../apps/web/src/reviews/pending';
import { captureSyncThrow, seededIntegers, DAY_MS } from './f01-fixtures';

/** An explicit designator is what makes the value one instant (never a naive local time). */
const EXPLICIT_INSTANT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/;

/** Absolute milliseconds of a fixture instant. */
function epoch(instant: string): number {
  return Date.parse(instant);
}

/** The returned value must name the expected instant and stay an explicit instant string. */
function expectInstant(actual: string, expected: string): void {
  expect(EXPLICIT_INSTANT.test(actual), `not an explicit ISO-8601 instant: ${actual}`).toBe(true);
  expect(Date.parse(actual), `expected ${actual} to be ${expected}`).toBe(epoch(expected));
}

describe('AC-F01-4 — the session anchor in whole-hour and UTC+7 zones', () => {
  it('maps Asia/Jakarta local midnight and noon (UTC+7, the DR-87 example zone)', () => {
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '00:00', 'Asia/Jakarta'),
      '2026-12-06T17:00:00.000Z',
    );
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '12:00', 'Asia/Jakarta'),
      '2026-12-07T05:00:00.000Z',
    );
  });

  it('maps UTC without shifting, and Asia/Kathmandu with its 45-minute offset (UTC+5:45)', () => {
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '00:00', 'UTC'),
      '2026-12-07T00:00:00.000Z',
    );
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '12:00', 'UTC'),
      '2026-12-07T12:00:00.000Z',
    );

    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '00:00', 'Asia/Kathmandu'),
      '2026-12-06T18:15:00.000Z',
    );
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '12:00', 'Asia/Kathmandu'),
      '2026-12-07T06:15:00.000Z',
    );
  });
});

describe('AC-F01-4 — DST-zone edges and leap day', () => {
  it('uses the offset in force at the local time, on the DST switch day', () => {
    // 2026-03-08 in America/New_York: 02:00 EST becomes 03:00 EDT, so local
    // midnight is still EST (UTC-5) and local noon is already EDT (UTC-4).
    expectInstant(
      zonedInstantFromLocalDate('2026-03-08', '00:00', 'America/New_York'),
      '2026-03-08T05:00:00.000Z',
    );
    expectInstant(
      zonedInstantFromLocalDate('2026-03-08', '12:00', 'America/New_York'),
      '2026-03-08T16:00:00.000Z',
    );

    // An ordinary winter day (EST, UTC-5) and an ordinary summer day (EDT, UTC-4).
    expectInstant(
      zonedInstantFromLocalDate('2026-12-07', '12:00', 'America/New_York'),
      '2026-12-07T17:00:00.000Z',
    );
    expectInstant(
      zonedInstantFromLocalDate('2026-07-01', '12:00', 'America/New_York'),
      '2026-07-01T16:00:00.000Z',
    );
  });

  it('accepts a leap day and refuses an impossible one', () => {
    expectInstant(
      zonedInstantFromLocalDate('2028-02-29', '12:00', 'UTC'),
      '2028-02-29T12:00:00.000Z',
    );

    for (const date of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-04-31', '07/12/2026', '']) {
      expect(
        captureSyncThrow(() => zonedInstantFromLocalDate(date, '12:00', 'UTC')),
        `expected a RangeError for the invalid date ${JSON.stringify(date)}`,
      ).toBeInstanceOf(RangeError);
    }
  });
});

describe('AC-F01-4 — invalid zones, purity and the two-pass conversion', () => {
  it('throws RangeError for an unknown or empty zone', () => {
    for (const zone of ['Mars/Olympus', 'Not/AZone', '']) {
      expect(
        captureSyncThrow(() => zonedInstantFromLocalDate('2026-12-07', '12:00', zone)),
        `expected a RangeError for the zone ${JSON.stringify(zone)}`,
      ).toBeInstanceOf(RangeError);
    }
  });

  it('is deterministic and advances by exactly one local day across a seeded sweep', () => {
    // The same inputs always give the same instant…
    const once = zonedInstantFromLocalDate('2026-12-07', '12:00', 'Asia/Jakarta');
    expect(zonedInstantFromLocalDate('2026-12-07', '12:00', 'Asia/Jakarta')).toBe(once);

    // …and 60 consecutive dates in one DST-free zone are 86 400 000 ms apart. The
    // date strings come from a fixed epoch, never from the wall clock, so the sweep
    // is reproducible on any machine (DR-88: no timezone matrix).
    const base = Date.UTC(2026, 10, 1);
    const dates: string[] = [];

    for (let index = 0; index < 60; index += 1) {
      dates.push(new Date(base + index * DAY_MS).toISOString().slice(0, 10));
    }
    // …and 20 seeded days in a later month, so the sweep is not one contiguous run.
    const seededDates = seededIntegers(20_261_207, 20, 28).map(
      (day) => `2027-01-${String(day + 1).padStart(2, '0')}`,
    );

    // Local noon at UTC+7 is 05:00Z on the same calendar date, and each following
    // calendar date is exactly one day (86 400 000 ms) later.
    let previous: number | null = null;
    for (const date of dates) {
      const instant = zonedInstantFromLocalDate(date, '12:00', 'Asia/Jakarta');

      expectInstant(instant, `${date}T05:00:00.000Z`);

      const milliseconds = Date.parse(instant);
      if (previous !== null) {
        expect(milliseconds - previous, `day step after ${date}`).toBe(DAY_MS);
      }
      previous = milliseconds;
    }

    // The seeded (non-contiguous) dates are checked for the same anchor, without a step claim.
    for (const date of seededDates) {
      expectInstant(
        zonedInstantFromLocalDate(date, '12:00', 'Asia/Jakarta'),
        `${date}T05:00:00.000Z`,
      );
    }
  });
});
