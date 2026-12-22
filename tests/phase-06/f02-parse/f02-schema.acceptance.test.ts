/**
 * F02 — the module-local zod output schema.
 *
 * Criterion: REQ-F02-2 ("returns a `ParsedActivity` that passes the module's strict zod schema")
 * together with REQ-F02-7 (fixed, deterministic rounding and a UTC ISO-8601 `startTime`) and
 * REQ-F02-8 (a fail-closed bound check on every numeric field).
 *
 * The schema is a contract for F03/F04, so the suites pin three things: every parsed fixture
 * validates, the schema is genuinely strict (an extra key, a missing key, an unknown source or an
 * out-of-range number is rejected), and the returned object carries exactly the contract keys with
 * the documented units.
 */
import { describe, expect, it } from 'vitest';

import { parseActivityFile, parsedActivitySchema } from '../../../apps/web/src/import/parse/index';

import { PARSABLE_FIXTURES } from '../../fixtures/phase-06/activity-files';

import type { ResultActivity } from './f02-helpers';

/** The exact key set of `ParsedActivity` (card §Interface Contract), in sorted order. */
const CONTRACT_KEYS = [
  'avgHr',
  'cadence',
  'distanceM',
  'elapsedTimeS',
  'elevationGainM',
  'laps',
  'maxHr',
  'movingTimeS',
  'source',
  'splitSource',
  'startTime',
];

const parse = (fixture: { readonly fileName: string; readonly bytes: Uint8Array }) =>
  parseActivityFile(fixture.fileName, fixture.bytes) as unknown as ResultActivity;

describe('F02 output schema (REQ-F02-2, REQ-F02-7, REQ-F02-8)', () => {
  it('REQ-F02-2: every parsed fixture passes the strict parsedActivitySchema', () => {
    for (const fixture of PARSABLE_FIXTURES) {
      const activity = parse(fixture);
      const validation = parsedActivitySchema.safeParse(activity);

      expect(validation.success, `${fixture.id}: parsedActivitySchema rejected the result`).toBe(
        true,
      );
    }
  });

  it('REQ-F02-2: parsedActivitySchema is strict — extra key, missing key, bad source, bad range', () => {
    const valid = parse(PARSABLE_FIXTURES[0] ?? throwMissingFixture());

    expect(parsedActivitySchema.safeParse(valid).success).toBe(true);

    // An extra key is refused (the schema is a strict object, not a passthrough one).
    expect(parsedActivitySchema.safeParse({ ...valid, sport: 'running' }).success).toBe(false);
    expect(parsedActivitySchema.safeParse({ ...valid, note: 'anything' }).success).toBe(false);

    // A missing required key is refused.
    const { laps, ...withoutLaps } = valid;
    expect(laps).toBeDefined();
    expect(parsedActivitySchema.safeParse(withoutLaps).success).toBe(false);

    // `source` is the import format only: Strava is out of Phase 6.
    expect(parsedActivitySchema.safeParse({ ...valid, source: 'strava' }).success).toBe(false);

    // Out-of-range and non-finite values are refused by the schema too (defence in depth).
    expect(parsedActivitySchema.safeParse({ ...valid, distanceM: 0 }).success).toBe(false);
    expect(parsedActivitySchema.safeParse({ ...valid, distanceM: 500_001 }).success).toBe(false);
    expect(parsedActivitySchema.safeParse({ ...valid, cadence: 400 }).success).toBe(false);
    expect(parsedActivitySchema.safeParse({ ...valid, elevationGainM: 10_001 }).success).toBe(
      false,
    );
    expect(parsedActivitySchema.safeParse({ ...valid, movingTimeS: Number.NaN }).success).toBe(
      false,
    );
    expect(parsedActivitySchema.safeParse({ ...valid, splitSource: 'device' }).success).toBe(false);
  });

  it('REQ-F02-7: exactly the contract keys, whole units and a UTC instant with milliseconds', () => {
    for (const fixture of PARSABLE_FIXTURES) {
      const activity = parse(fixture);
      const label = fixture.id;

      expect(Object.keys(activity).sort(), `${label}: contract key set`).toEqual(CONTRACT_KEYS);
      expect(activity.source, `${label}: source`).toBe(fixture.format);
      expect(activity.startTime, `${label}: startTime must be a UTC instant with ms`).toMatch(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u,
      );

      expect(Number.isInteger(activity.distanceM), `${label}: distanceM is whole meters`).toBe(
        true,
      );
      expect(activity.distanceM, `${label}: distanceM must be positive`).toBeGreaterThan(0);
      expect(Number.isInteger(activity.movingTimeS), `${label}: movingTimeS is whole seconds`).toBe(
        true,
      );
      expect(
        activity.movingTimeS,
        `${label}: movingTimeS must not be negative`,
      ).toBeGreaterThanOrEqual(0);

      if (activity.elapsedTimeS !== null) {
        expect(
          Number.isInteger(activity.elapsedTimeS),
          `${label}: elapsedTimeS is whole seconds`,
        ).toBe(true);
      }

      for (const field of ['avgHr', 'maxHr', 'cadence', 'elevationGainM'] as const) {
        const value = activity[field];
        if (value !== null) {
          expect(Number.isInteger(value), `${label}: ${field} must be a whole number or null`).toBe(
            true,
          );
        }
      }

      expect(['laps', 'auto-1km', 'none'], `${label}: splitSource`).toContain(activity.splitSource);
      expect(Array.isArray(activity.laps), `${label}: laps must be an array`).toBe(true);
      expect(Array.isArray(activity.laps) ? activity.laps.length : -1).toBeLessThanOrEqual(500);

      if (activity.laps.length > 0) {
        expect(
          activity.splitSource,
          `${label}: laps present -> a documented split source`,
        ).not.toBe('none');
      } else {
        expect(activity.splitSource, `${label}: no laps -> splitSource none`).toBe('none');
      }

      activity.laps.forEach((lap, position) => {
        expect(lap.index, `${label}: lap index ascends from 1`).toBe(position + 1);
        expect(lap.distanceM, `${label}: lap distance is positive`).toBeGreaterThan(0);
        expect(Number.isInteger(lap.distanceM), `${label}: lap distance is whole meters`).toBe(
          true,
        );
        expect(Number.isInteger(lap.durationS), `${label}: lap duration is whole seconds`).toBe(
          true,
        );
        expect(lap.durationS, `${label}: lap duration is not negative`).toBeGreaterThanOrEqual(0);
        if (lap.avgHr !== null) {
          expect(Number.isInteger(lap.avgHr), `${label}: lap HR is a whole number or null`).toBe(
            true,
          );
        }
      });
    }
  });
});

/** Guards the array index access above without a non-null assertion. */
function throwMissingFixture(): never {
  throw new Error('the parsable fixture list must not be empty');
}
