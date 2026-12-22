/**
 * F02 — GPX parsing.
 *
 * Criteria: AC-F02-1 (distance/time within 1 %), AC-F02-2 (start time, HR, cadence, elevation
 * gain, `splitSource`, lap count), AC-F02-8 (1 km auto-splits with a final partial split),
 * REQ-F02-5 (`hr`/`cad` local names only — anything else is ignored, never guessed) and AC-F02-7
 * (hostile metadata stays data or is rejected, never executed or echoed).
 *
 * A GPX track carries no device laps, so every valid GPX fixture must fall back to the 1 km split
 * definition of REQ-F02-6 / DR-75 item 7.
 */
import { describe, expect, it } from 'vitest';

import { ImportError, parseActivityFile } from '../../../apps/web/src/import/parse/index';

import {
  GPX_HOSTILE_CONTROL_CHARS,
  GPX_HOSTILE_TEXT,
  GPX_NO_EXTENSIONS,
  GPX_RUN,
  GPX_SMALL_AUTO_SPLITS,
  XSS_PAYLOAD,
  XSS_PAYLOAD_2,
} from '../../fixtures/phase-06/activity-files';

import {
  captureOutcome,
  expectBoundedMessage,
  expectImportError,
  expectIntegerOrNull,
  expectLaps,
  expectWithinPercent,
  fixtureLabel,
} from './f02-helpers';
import type { ResultActivity } from './f02-helpers';

const parseGpx = (fixture: { readonly fileName: string; readonly bytes: Uint8Array }) =>
  parseActivityFile(fixture.fileName, fixture.bytes) as unknown as ResultActivity;

describe('F02 GPX parsing (AC-F02-1, AC-F02-2, AC-F02-8, REQ-F02-5)', () => {
  it('AC-F02-1: distance and moving time are within 1 % of the expected values', () => {
    const activity = parseGpx(GPX_RUN);
    const expected = GPX_RUN.expected;

    expect(activity.source).toBe('gpx');
    expect(expected).not.toBeNull();
    expectWithinPercent(
      activity.distanceM,
      expected?.distanceM ?? 0,
      `${fixtureLabel(GPX_RUN)} distance`,
    );
    expectWithinPercent(
      activity.movingTimeS,
      expected?.movingTimeS ?? 0,
      `${fixtureLabel(GPX_RUN)} moving time`,
    );
    expect(activity.startTime).toBe(expected?.startTime);
    expect(activity.elapsedTimeS).toBe(expected?.elapsedTimeS);
    expectIntegerOrNull(activity.distanceM, 'distanceM');
    expectIntegerOrNull(activity.movingTimeS, 'movingTimeS');
  });

  it('AC-F02-2: HR, cadence, elevation gain, splitSource and lap count', () => {
    const activity = parseGpx(GPX_RUN);
    const expected = GPX_RUN.expected;

    // 208 points alternating 140/160 bpm and 170/180 spm: the half-up means are exact.
    expect(activity.avgHr).toBe(150);
    expect(activity.maxHr).toBe(160);
    expect(activity.cadence).toBe(175);
    // <ele> rises by exactly 1 m per point over 207 segments.
    expect(activity.elevationGainM).toBe(207);
    expect(activity.splitSource).toBe('auto-1km');
    expect(activity.laps.length).toBe(expected?.laps.kind === 'auto' ? expected.laps.count : -1);
  });

  it('AC-F02-8: 1 km auto-splits with a final partial split (12 laps, 2 laps, 1 lap)', () => {
    const activity = parseGpx(GPX_RUN);
    const expected = GPX_RUN.expected;

    if (expected?.laps.kind !== 'auto') {
      throw new Error('the GPX happy-path fixture must expect auto splits');
    }

    expectLaps(activity.laps, expected.laps, { toleranceM: expected.distanceM * 0.01 });

    // Every full kilometre is present and the remainder is the final partial split.
    expect(activity.laps).toHaveLength(expected.laps.count);
    expect(activity.laps[0]?.distanceM).toBe(1000);
    expect(activity.laps[activity.laps.length - 1]?.distanceM).toBeLessThan(1000);

    // The laps must add up to the activity distance (within the 1 % band).
    const lapSum = activity.laps.reduce((total, lap) => total + lap.distanceM, 0);
    expectWithinPercent(lapSum, activity.distanceM, 'GPX lap sum vs distance', 0.01);

    // A short track still yields the single partial split; a longer one yields two laps.
    const short = parseGpx(GPX_NO_EXTENSIONS);
    const shortExpected = GPX_NO_EXTENSIONS.expected;
    if (shortExpected?.laps.kind !== 'auto') {
      throw new Error('the short GPX fixture must expect auto splits');
    }

    expect(short.splitSource).toBe('auto-1km');
    expectLaps(short.laps, shortExpected.laps, { toleranceM: shortExpected.distanceM * 0.01 });
    expect(short.laps).toHaveLength(1);

    const longer = parseGpx(GPX_SMALL_AUTO_SPLITS);
    const longerExpected = GPX_SMALL_AUTO_SPLITS.expected;
    if (longerExpected?.laps.kind !== 'auto') {
      throw new Error('the 1.5 km GPX fixture must expect auto splits');
    }

    expect(longer.splitSource).toBe('auto-1km');
    expectLaps(longer.laps, longerExpected.laps, { toleranceM: longerExpected.distanceM * 0.01 });
    expect(longer.laps).toHaveLength(2);
    expect(longer.laps[0]?.distanceM).toBe(1000);
    expect(longer.laps[1]?.distanceM).toBeGreaterThan(0);
    expect(longer.laps[1]?.distanceM).toBeLessThan(1000);
  });

  it('REQ-F02-5: unnamed extensions are never guessed; absent HR/cadence/elevation stay null', () => {
    const activity = parseGpx(GPX_NO_EXTENSIONS);

    // The fixture carries <gpxtpx:atemp>25</gpxtpx:atemp>, <gpxtpx:cadence>999</gpxtpx:cadence> and
    // <power>300</power> on every point: none of them is a name REQ-F02-5 reads, so no measurement
    // may be inferred (a guessed cadence of 999 would also fail the shared 0..300 bound).
    expect(activity.avgHr).toBeNull();
    expect(activity.maxHr).toBeNull();
    expect(activity.cadence).toBeNull();
    expect(activity.laps.every((lap) => lap.avgHr === null)).toBe(true);
    // No <ele> element at all: elevation gain is unknown, not zero.
    expect(activity.elevationGainM).toBeNull();
    // The track itself is still a real activity with its own distance and time.
    expectWithinPercent(
      activity.distanceM,
      GPX_NO_EXTENSIONS.expected?.distanceM ?? 0,
      'unknown-extension GPX distance',
    );
  });

  it('AC-F02-7: a script payload in metadata stays data and never reaches an error message', () => {
    // Well-formed document whose <name>/<desc> carry a script payload and 10 000-char strings.
    const hostile = captureOutcome(() => parseGpx(GPX_HOSTILE_TEXT));

    if (hostile.threw) {
      // AC-F02-7 allows rejection; then the message must stay bounded and payload-free.
      expectImportError(hostile.error);
      expectBoundedMessage(hostile.error);
      expect((hostile.error as ImportError).message).not.toContain('alert');
    } else {
      const parsed = hostile.value as ResultActivity;
      const serialized = JSON.stringify(parsed);
      expect(serialized).not.toContain(XSS_PAYLOAD);
      expect(serialized).not.toContain(XSS_PAYLOAD_2);
      expect(serialized).not.toContain('alert(1)');
      // The track itself still parses to its expected distance.
      const expected = GPX_HOSTILE_TEXT.expected;
      expectWithinPercent(parsed.distanceM, expected?.distanceM ?? 0, 'hostile GPX distance');
    }

    // Control characters and an unbalanced tag: either outcome, but a rejection must be typed,
    // bounded and payload-free.
    const rejected = captureOutcome(() => parseGpx(GPX_HOSTILE_CONTROL_CHARS));
    if (rejected.threw) {
      expectImportError(rejected.error);
      expectBoundedMessage(rejected.error);
      expect((rejected.error as ImportError).message).not.toContain('alert');
      expect((rejected.error as ImportError).message).not.toContain('img');
    } else {
      expect(JSON.stringify(rejected.value)).not.toContain('alert(1)');
    }
  });
});
