/**
 * F02 — Barrel acceptance tests (REQ-F02-10, AC-F02-11).
 *
 * The nine F02 helpers (the card's Interface Contract + `isValidLocalDate`)
 * must be reachable from `packages/shared/src/index.ts` as the exact module
 * bindings, and the F01 surface must stay reachable. The barrel is imported by
 * relative path (DR-21).
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/shared/src/index';
import * as localDate from '../../../packages/shared/src/date/local-date';
import * as week from '../../../packages/shared/src/date/week';
import * as duration from '../../../packages/shared/src/units/duration';
import * as pace from '../../../packages/shared/src/units/pace';

const F02_EXPORTS = [
  'isValidLocalDate',
  'toLocalDate',
  'mondayOfWeek',
  'weeksBetween',
  'paceSecPerKm',
  'formatPace',
  'parsePace',
  'formatDuration',
  'parseDuration',
] as const;

const F01_EXPORTS = [
  'RECORD_SCHEMA_VERSION',
  'recordBaseShape',
  'ulidSchema',
  'isUlid',
  'createUlid',
  'ULID_LENGTH',
  'isoDateTimeSchema',
  'localDateSchema',
  'weekdaySchema',
  'hhmmSchema',
  'stripControlChars',
  'safeTextSchema',
] as const;

describe('AC-F02-11 — the barrel exports every F02 helper', () => {
  it.each(F02_EXPORTS)('re-exports %s as a function', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(typeof barrel[name], name).toBe('function');
  });

  it.each(F01_EXPORTS)('keeps the F01 export %s reachable', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('re-exports the modules themselves (identity, not a re-implementation)', () => {
    expect(barrel.isValidLocalDate).toBe(localDate.isValidLocalDate);
    expect(barrel.toLocalDate).toBe(localDate.toLocalDate);
    expect(barrel.mondayOfWeek).toBe(week.mondayOfWeek);
    expect(barrel.weeksBetween).toBe(week.weeksBetween);
    expect(barrel.formatDuration).toBe(duration.formatDuration);
    expect(barrel.parseDuration).toBe(duration.parseDuration);
    expect(barrel.paceSecPerKm).toBe(pace.paceSecPerKm);
    expect(barrel.formatPace).toBe(pace.formatPace);
    expect(barrel.parsePace).toBe(pace.parsePace);
  });

  it('behaves as the same helpers through the barrel', () => {
    expect(barrel.formatPace(barrel.paceSecPerKm(21097.5, 8542))).toBe('6:45');
    expect(barrel.formatPace(barrel.parsePace('7:23') ?? Number.NaN)).toBe('7:23');
    expect(barrel.formatDuration(barrel.parseDuration('2:22:22') ?? Number.NaN)).toBe('2:22:22');
    expect(barrel.toLocalDate('2026-12-05T17:00:00Z', 'Asia/Jakarta')).toBe('2026-12-06');
    expect(barrel.mondayOfWeek(barrel.toLocalDate('2026-12-06T05:30:00Z', 'UTC'))).toBe(
      '2026-11-30',
    );
    expect(barrel.isValidLocalDate(barrel.mondayOfWeek('2026-12-06'))).toBe(true);
    expect(barrel.weeksBetween('2026-11-30', '2027-06-20')).toBe(28);
  });
});
