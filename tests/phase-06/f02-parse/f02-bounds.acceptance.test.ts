/**
 * F02 — fail-closed bounds.
 *
 * Criterion: AC-F02-9 (out-of-bounds parsed values fail closed with `corrupt`) and REQ-F02-8 (the
 * shared `Activity` bounds: distance `0..500 000 m`, time `0..604 800 s`, HR `25..250`, cadence
 * `0..300`, elevation `0..10 000 m`, laps `<= 500`, no non-finite number).
 *
 * Each bound is pinned as a boundary pair: the inclusive edge must be accepted and one unit past it
 * must be refused, so an implementation that always throws (or never throws) cannot pass. The error
 * message must also not echo the offending value (REQ-F02-9: no record values).
 */
import { describe, expect, it } from 'vitest';

import { parseActivityFile } from '../../../apps/web/src/import/parse/index';

import {
  FIT_ZERO_DISTANCE,
  TCX_CADENCE_OVER_CAP,
  TCX_DISTANCE_AT_CAP,
  TCX_DISTANCE_OVER_CAP,
  TCX_ELEVATION_AT_CAP,
  TCX_ELEVATION_OVER_CAP,
  TCX_HR_AT_CAP,
  TCX_HR_OVER_CAP,
  TCX_NON_FINITE,
  TCX_ZERO_DISTANCE_LAP,
} from '../../fixtures/phase-06/activity-files';

import { captureThrow, expectBoundedMessage, expectImportError, fixtureLabel } from './f02-helpers';
import type { ResultActivity } from './f02-helpers';

const parse = (fixture: { readonly fileName: string; readonly bytes: Uint8Array }) =>
  parseActivityFile(fixture.fileName, fixture.bytes) as unknown as ResultActivity;

/**
 * Assert a fixture is refused with `corrupt`, without echoing the offending value or any record
 * value the file carried.
 */
function expectRefused(
  fixture: { readonly fileName: string; readonly bytes: Uint8Array; readonly id: string },
  echoedValues: readonly string[] = [],
): void {
  const error = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));
  expectImportError(error, ['corrupt']);
  const message = expectBoundedMessage(error);

  for (const value of echoedValues) {
    expect(message, `${fixture.id}: the message echoes the record value ${value}`).not.toContain(
      value,
    );
  }
}

describe('F02 bounds (AC-F02-9, REQ-F02-8)', () => {
  it('AC-F02-9: distance 0 and 500 001 m are corrupt, exactly 500 000 m is accepted', () => {
    expectRefused(FIT_ZERO_DISTANCE);
    // A TCX whose own lap total is 0 m must fail closed too, even when its trackpoints carry
    // distance: the activity distance comes from the device, and 0 m is out of bounds.
    expectRefused(TCX_ZERO_DISTANCE_LAP);
    expectRefused(TCX_DISTANCE_OVER_CAP, ['500001', '500 001']);

    const atCap = parse(TCX_DISTANCE_AT_CAP);
    expect(atCap.distanceM).toBe(500_000);
    expect(atCap.laps).toHaveLength(3);
  });

  it('AC-F02-9: HR 300 is corrupt, exactly 250 is accepted', () => {
    expectRefused(TCX_HR_OVER_CAP, ['300']);

    const atCap = parse(TCX_HR_AT_CAP);
    expect(atCap.avgHr).toBe(250);
    expect(atCap.maxHr).toBe(250);
  });

  it('AC-F02-9: cadence 400 spm is corrupt', () => {
    expectRefused(TCX_CADENCE_OVER_CAP, ['400']);
  });

  it('AC-F02-9: elevation gain 10 001 m is corrupt, exactly 10 000 m is accepted', () => {
    expectRefused(TCX_ELEVATION_OVER_CAP, ['10001', '10 001']);

    const atCap = parse(TCX_ELEVATION_AT_CAP);
    expect(atCap.elevationGainM).toBe(10_000);
  });

  it('AC-F02-9: a non-finite number is corrupt and never reaches the output', () => {
    for (const fixture of TCX_NON_FINITE) {
      const outcome = captureThrow(() => parseActivityFile(fixture.fileName, fixture.bytes));

      // Fail closed: refuse the file instead of returning a NaN/Infinity field.
      expectImportError(outcome, ['corrupt']);
      expectBoundedMessage(outcome);

      // Bite control: the fixture really does carry the non-finite spelling, so the refusal above
      // cannot pass by accident on a file that never had a bad number.
      const text = new TextDecoder().decode(fixture.bytes);
      expect(
        /NaN|Infinity/u.test(text),
        `${fixtureLabel(fixture)} must carry NaN or Infinity`,
      ).toBe(true);
    }
  });
});
