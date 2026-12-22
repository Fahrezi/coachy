/**
 * F02 — TCX parsing.
 *
 * Criteria: AC-F02-1 (distance/time within 1 %), AC-F02-2 (start time, HR, cadence, elevation
 * gain, `splitSource`, lap count), AC-F02-8 (device laps, and the 1 km fallback when a device lap
 * is unusable) and REQ-F02-5 (`HeartRateBpm/Value`, `Cadence`, `ns3:hr` local names only).
 *
 * A TCX `Lap` is a device lap only when it has a positive distance (REQ-F02-6). The zero-distance
 * fixture proves the file then falls back to the cumulative-distance points, and the `ns3:hr`
 * fixture proves the namespace prefix is stripped to its local name rather than ignored.
 */
import { describe, expect, it } from 'vitest';

import { parseActivityFile } from '../../../apps/web/src/import/parse/index';

import {
  TCX_LAP_CAP,
  TCX_LAP_WITHOUT_DISTANCE,
  TCX_LAPS_OVER_CAP,
  TCX_MAIN,
  TCX_MAIN_EXPECTED,
  TCX_NS3_HR,
} from '../../fixtures/phase-06/activity-files';

import { expectIntegerOrNull, expectLaps, expectWithinPercent, fixtureLabel } from './f02-helpers';
import type { ResultActivity } from './f02-helpers';

const parseTcx = (fixture: { readonly fileName: string; readonly bytes: Uint8Array }) =>
  parseActivityFile(fixture.fileName, fixture.bytes) as unknown as ResultActivity;

describe('F02 TCX parsing (AC-F02-1, AC-F02-2, AC-F02-8, REQ-F02-5)', () => {
  it('AC-F02-1: distance and moving time are within 1 % of the expected values', () => {
    const activity = parseTcx(TCX_MAIN);

    expect(activity.source).toBe('tcx');
    expectWithinPercent(
      activity.distanceM,
      TCX_MAIN_EXPECTED.distanceM,
      `${fixtureLabel(TCX_MAIN)} distance`,
    );
    expectWithinPercent(
      activity.movingTimeS,
      TCX_MAIN_EXPECTED.movingTimeS,
      `${fixtureLabel(TCX_MAIN)} moving time`,
    );
    expect(activity.startTime).toBe(TCX_MAIN_EXPECTED.startTime);
    expect(activity.elapsedTimeS).toBe(TCX_MAIN_EXPECTED.elapsedTimeS);
    expectIntegerOrNull(activity.distanceM, 'distanceM');
    expectIntegerOrNull(activity.movingTimeS, 'movingTimeS');
  });

  it('AC-F02-2: HR, cadence, elevation gain, splitSource and lap count', () => {
    const activity = parseTcx(TCX_MAIN);

    expect(activity.avgHr).toBe(150);
    expect(activity.maxHr).toBe(160);
    expect(activity.cadence).toBe(175);
    // <AltitudeMeters> rises by 2 m per trackpoint over 36 points: exactly 70 m of gain.
    expect(activity.elevationGainM).toBe(70);
    expect(activity.splitSource).toBe('laps');
    expect(activity.laps).toHaveLength(3);
  });

  it('AC-F02-8: device laps keep index, distance, duration and their own average HR', () => {
    const activity = parseTcx(TCX_MAIN);

    expect(activity.splitSource).toBe('laps');
    expectLaps(activity.laps, TCX_MAIN_EXPECTED.laps);
    expect(activity.laps.map((lap) => lap.index)).toEqual([1, 2, 3]);
  });

  it('REQ-F02-5: ns3:hr and Cadence local names are read, a <Lap> without average HR is null', () => {
    const activity = parseTcx(TCX_NS3_HR);

    // HR only exists inside <Extensions><ns3:TPX><ns3:hr>: the prefix is stripped to `hr`.
    expect(activity.avgHr).toBe(152);
    expect(activity.maxHr).toBe(152);
    expect(activity.cadence).toBe(176);
    expect(activity.splitSource).toBe('laps');
    expect(activity.laps).toHaveLength(1);
    // The lap element carries no <AverageHeartRateBpm>, so the lap HR is unknown (REQ-F02-6).
    expect(activity.laps[0]?.avgHr).toBeNull();
  });

  it('AC-F02-8 + REQ-F02-6: a lap without a distance falls back to 1 km auto-splits', () => {
    const activity = parseTcx(TCX_LAP_WITHOUT_DISTANCE);
    const expected = TCX_LAP_WITHOUT_DISTANCE.expected;

    if (expected?.laps.kind !== 'auto') {
      throw new Error('the lap-without-distance TCX fixture must expect auto splits');
    }

    // A lap needs a positive distance to be a device lap (REQ-F02-6), so the file falls back to
    // the cumulative-distance points instead of producing an empty or zero-length lap list.
    expect(activity.splitSource).toBe('auto-1km');
    expectLaps(activity.laps, expected.laps, { toleranceM: expected.distanceM * 0.01 });
    expect(activity.laps).toHaveLength(2);
    expect(activity.laps[0]?.distanceM).toBe(1000);
    expectWithinPercent(activity.distanceM, expected.distanceM, 'lap-less TCX distance');
    expect(activity.avgHr).toBe(150);
    expect(activity.maxHr).toBe(150);
    expect(activity.elevationGainM).toBeNull();
  });

  it('REQ-F02-6 boundary: exactly 500 device laps are used, 501 are not laps at all', () => {
    const atCap = parseTcx(TCX_LAP_CAP);

    expect(atCap.splitSource).toBe('laps');
    expect(atCap.laps).toHaveLength(500);
    expect(atCap.distanceM).toBe(50_000);
    expectLaps(atCap.laps, TCX_LAP_CAP.expected?.laps ?? { kind: 'none' });

    // 501 laps fail the `1..500` rule, and a point-less file has nothing to auto-split from, so the
    // activity keeps its own totals but publishes no laps instead of 501 the schema would refuse.
    const overCap = parseTcx(TCX_LAPS_OVER_CAP);
    expect(overCap.splitSource).toBe('none');
    expect(overCap.laps).toEqual([]);
    expect(overCap.distanceM).toBe(50_100);
    expect(overCap.movingTimeS).toBe(15_030);
  });
});
