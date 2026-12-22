import FitParser from 'fit-file-parser';

import { ImportError } from './errors';
import { MAX_DURATION_S } from './limits';
import {
  averageRounded,
  elevationGainFromAltitudes,
  formatInstant,
  instantOf,
  maxOrNull,
  resolveSplits,
  roundOrNull,
  roundToInteger,
  type RawLap,
  type SplitPoint,
} from './normalize';
import { validateParsedActivity, type ParsedActivity } from './schema';

/**
 * FIT import via `fit-file-parser` (REQ-F02-3; DR-74 item A1).
 *
 * The library decodes the binary format; this module owns the *mapping*: which library field feeds
 * which app unit, the FIT "invalid" sentinels, the moving-time fallback chain and the lap/split
 * decision. Nothing here reads a clock, the DOM or the network, and every failure path becomes
 * `ImportError`.
 *
 * Cadence: DR-75 item 8 allows only `avg_running_cadence` (steps per minute). A bike cadence
 * (`avg_cadence`) is never doubled into a step cadence, so when the session does not carry a
 * running cadence the result is `null`.
 */

/** The library's parsed document type, taken from its own API so no duplicate shape is declared. */
type FitDocument = Awaited<ReturnType<FitParser['parseAsync']>>;
type FitSession = NonNullable<FitDocument['sessions']>[number];
type FitLap = NonNullable<FitDocument['laps']>[number];
type FitRecord = NonNullable<FitDocument['records']>[number];

/** FIT encodes "no value" as an all-ones sentinel per base type; those are absences, not data. */
const INVALID_UINT8 = 0xff;
const INVALID_UINT16 = 0xffff;
const INVALID_UINT32 = 0xffff_ffff;

/**
 * Parse FIT bytes into a validated `ParsedActivity`.
 *
 * Throws `ImportError('corrupt')` for a truncated file, a bad header/file CRC, or output that fails
 * the strict schema, and `ImportError('no-records')` when the file carries no start time or no
 * distance at all.
 */
export function parseFitActivity(bytes: Uint8Array): ParsedActivity {
  const fitDocument = readFitDocument(bytes);
  const session = fitDocument.sessions?.[0] ?? null;
  const records = fitDocument.records ?? [];
  const deviceLaps = fitDocument.laps ?? [];

  const startEpochMs = startInstantOf(session, records, deviceLaps);
  if (startEpochMs === null) {
    throw new ImportError('no-records');
  }

  const distanceM = distanceOf(session, records, deviceLaps);
  if (distanceM === null) {
    throw new ImportError('no-records');
  }

  const points = splitPointsOf(records, startEpochMs);
  const { laps, splitSource } = resolveSplits(rawLapsOf(deviceLaps), points);

  const elapsedFromRecords = spanOf(records);
  const elapsedTimeS =
    durationOf(session?.total_elapsed_time, INVALID_UINT32) ?? elapsedFromRecords;
  const movingTimeS =
    durationOf(session?.total_moving_time, INVALID_UINT32) ??
    durationOf(session?.total_timer_time, INVALID_UINT32) ??
    elapsedTimeS ??
    0;

  const recordHeartRates = records.map((record) => measurementOf(record.heart_rate, INVALID_UINT8));

  return validateParsedActivity({
    source: 'fit',
    startTime: formatInstant(startEpochMs),
    distanceM: roundToInteger(distanceM),
    movingTimeS: clampSeconds(movingTimeS),
    elapsedTimeS: elapsedTimeS === null ? null : clampSeconds(elapsedTimeS),
    avgHr: roundOrNull(
      measurementOf(session?.avg_heart_rate, INVALID_UINT8) ??
        averageRounded(defined(recordHeartRates)),
    ),
    maxHr: roundOrNull(
      measurementOf(session?.max_heart_rate, INVALID_UINT8) ?? maxOrNull(defined(recordHeartRates)),
    ),
    cadence: roundOrNull(runningCadenceOf(session)),
    elevationGainM: roundOrNull(
      finiteOf(session?.total_ascent, INVALID_UINT16) ??
        elevationGainFromAltitudes(records.map((record) => record.altitude ?? Number.NaN)),
    ),
    laps,
    splitSource,
  });
}

/**
 * Run the library and insist on a real answer.
 *
 * `force: false` is deliberate: it makes the library stop on a bad header or file CRC instead of
 * silently returning half a file. A stop without a callback (the library's CRC path) is treated as
 * corruption too, so a bad CRC can never be mistaken for "no records".
 */
function readFitDocument(bytes: Uint8Array): FitDocument {
  const parser = new FitParser({ force: false, mode: 'list' });
  let answered = false;
  let failure: string | undefined;
  let parsedDocument: FitDocument | undefined;

  try {
    parser.parse(toArrayBuffer(bytes), (error, data) => {
      answered = true;
      failure = error;
      parsedDocument = data;
    });
  } catch {
    throw new ImportError('corrupt');
  }

  if (!answered || failure !== undefined || parsedDocument === undefined) {
    throw new ImportError('corrupt');
  }

  return parsedDocument;
}

/** A private copy of the bytes, so the library can never mutate the caller's buffer. */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  // The copy owns a plain `ArrayBuffer`; the cast only drops `ArrayBufferLike`.
  return copy.buffer as ArrayBuffer;
}

function startInstantOf(
  session: FitSession | null,
  records: readonly FitRecord[],
  deviceLaps: readonly FitLap[],
): number | null {
  const candidates: unknown[] = [
    session?.start_time,
    records[0]?.timestamp,
    deviceLaps[0]?.start_time,
  ];

  for (const candidate of candidates) {
    const instant = instantOf(candidate);
    if (instant !== null) {
      return instant;
    }
  }

  return null;
}

/**
 * Session distance wins; otherwise the last record that carries a cumulative distance, otherwise
 * the sum of the device laps. A session that reports `0 m` (a device that never measured distance)
 * falls through to those sources instead of masking them.
 */
function distanceOf(
  session: FitSession | null,
  records: readonly FitRecord[],
  deviceLaps: readonly FitLap[],
): number | null {
  const fromSession = finiteOf(session?.total_distance, INVALID_UINT32);
  if (fromSession !== null && fromSession > 0) {
    return fromSession;
  }

  let fromRecords: number | null = null;
  for (const record of records) {
    const distance = finiteOf(record.distance, INVALID_UINT32);
    if (distance !== null) {
      fromRecords = distance;
    }
  }

  if (fromRecords !== null) {
    return fromRecords;
  }

  let lapTotal = 0;
  for (const lap of deviceLaps) {
    const distance = finiteOf(lap.total_distance, INVALID_UINT32);
    if (distance === null) {
      return fromSession;
    }
    lapTotal += distance;
  }

  return lapTotal > 0 ? lapTotal : fromSession;
}

/** Absolute elapsed seconds from the first to the last record, when the session omits it. */
function spanOf(records: readonly FitRecord[]): number | null {
  const instants: number[] = [];
  for (const record of records) {
    const instant = instantOf(record.timestamp);
    if (instant !== null) {
      instants.push(instant);
    }
  }

  if (instants.length < 2) {
    return null;
  }

  const span = (instants[instants.length - 1] - instants[0]) / 1_000;

  return span >= 0 ? span : null;
}

/** Cumulative-distance samples for the 1 km auto-split fallback (REQ-F02-6). */
function splitPointsOf(records: readonly FitRecord[], startEpochMs: number): SplitPoint[] {
  const points: SplitPoint[] = [];

  for (const record of records) {
    const distanceM = finiteOf(record.distance, INVALID_UINT32);
    const instant = instantOf(record.timestamp);
    if (distanceM === null || instant === null) {
      continue;
    }

    points.push({ distanceM, timeS: (instant - startEpochMs) / 1_000 });
  }

  return points;
}

/** Device laps as the split resolver wants them: raw units, unrounded. */
function rawLapsOf(deviceLaps: readonly FitLap[]): RawLap[] {
  return deviceLaps.map((lap) => ({
    distanceM: finiteOf(lap.total_distance, INVALID_UINT32) ?? Number.NaN,
    durationS:
      finiteOf(lap.total_timer_time, INVALID_UINT32) ??
      finiteOf(lap.total_elapsed_time, INVALID_UINT32) ??
      finiteOf(lap.total_moving_time, INVALID_UINT32) ??
      Number.NaN,
    avgHr: measurementOf(lap.avg_heart_rate, INVALID_UINT8),
  }));
}

/**
 * `avg_running_cadence`, read structurally: the library's typed session shape does not name the
 * field, so a file that carries it is read without widening our own contract.
 */
function runningCadenceOf(session: FitSession | null): number | null {
  if (session === null) {
    return null;
  }

  const value = (session as unknown as Record<string, unknown>).avg_running_cadence;
  if (typeof value !== 'number' || !Number.isFinite(value) || value === INVALID_UINT8) {
    return null;
  }

  return value > 0 ? value : null;
}

/** A FIT measurement: `null` for the type's invalid sentinel and for a zero reading. */
function measurementOf(value: number | undefined, invalid: number): number | null {
  const finite = finiteOf(value, invalid);

  return finite === null || finite <= 0 ? null : finite;
}

/** A FIT duration: a present-and-positive value, so `0 s` falls through to the next source. */
function durationOf(value: number | undefined, invalid: number): number | null {
  return measurementOf(value, invalid);
}

/** A FIT number that is present and not its base type's invalid sentinel. */
function finiteOf(value: number | undefined, invalid: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value === invalid) {
    return null;
  }

  return value;
}

function defined(values: readonly (number | null)[]): number[] {
  return values.filter((value): value is number => value !== null);
}

function clampSeconds(seconds: number): number {
  return Math.min(MAX_DURATION_S, Math.max(0, roundToInteger(seconds)));
}
