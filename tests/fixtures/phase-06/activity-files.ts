/**
 * Phase 06 F02 — QA-owned synthetic activity-file fixtures (FIT / GPX / TCX).
 *
 * This module *is* the committed deterministic generator DR-76 item 1 requires: it builds every
 * fixture byte-for-byte from constants (no clock read, no `Math.random`, no network, no file I/O),
 * so a fixture can never drift and no binary blob has to be committed. Everything is synthetic —
 * no real health data, no real athlete, no real device export (AGENTS).
 *
 * Contract source, never the implementation:
 * - `docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers.md` (REQ-F02-1..10, AC-F02-1..11)
 * - `docs/reports/phase-06/plan.md` §Interface Contracts
 * - DR-74 (the two parser libraries), DR-75 items 7-9 and 11 (split fallback, cadence unit,
 *   rounding, error surface), DR-76 item 1 (fixtures live here, QA-owned)
 * - `packages/shared/src/domain/activity.ts` bounds (`0..500 000 m`, `0..604 800 s`, HR `25..250`,
 *   cadence `0..300`, elevation `0..10 000 m`, laps `<= 500`)
 *
 * FIT encoding notes (the fixtures must be byte-correct, not merely plausible):
 * - 12-byte header (`0x0C` header-size byte, protocol `0x10`, `.FIT` marker, data length), then
 *   definition/data messages, then the standard FIT CRC-16 over every byte before it.
 * - Field numbers are the public FIT profile numbers (session 18, lap 19, record 20, file_id 0);
 *   only fields the pinned library resolves to a name are used, so a fixture value can never be
 *   silently dropped by an unknown-field number.
 * - `avg_running_cadence` is **not** emitted, and cannot be: the pinned `fit-file-parser` 3.1.3
 *   session profile has no such field. The FIT cadence expectation is therefore `null`
 *   (DR-75 item 8: absent means `null`, a bike cadence is never doubled). The bike-cadence fixture
 *   carries session field 18 `avg_cadence` (a bike cadence) to prove it is not doubled.
 *
 * All exported `Uint8Array` fixtures are module-level constants: callers must treat them as
 * read-only and copy before mutating (the fuzz suite does exactly that).
 */

export type FixtureFormat = 'fit' | 'gpx' | 'tcx';

/** One device lap as the shared `ActivityLap` shape requires it. */
export interface FixtureLap {
  readonly index: number;
  readonly distanceM: number;
  readonly durationS: number;
  readonly avgHr: number | null;
}

/** How the expected laps are produced (REQ-F02-6 / DR-75 item 7). */
export type ExpectedLaps =
  | { readonly kind: 'device'; readonly laps: readonly FixtureLap[] }
  | { readonly kind: 'auto'; readonly count: number; readonly partialM: number }
  | { readonly kind: 'none' };

/** The expected `ParsedActivity` for one valid fixture. */
export interface ExpectedActivity {
  readonly startTime: string;
  readonly distanceM: number;
  readonly movingTimeS: number;
  readonly elapsedTimeS: number | null;
  readonly avgHr: number | null;
  readonly maxHr: number | null;
  readonly cadence: number | null;
  readonly elevationGainM: number | null;
  readonly splitSource: 'laps' | 'auto-1km' | 'none';
  readonly laps: ExpectedLaps;
}

export interface Fixture {
  readonly id: string;
  readonly fileName: string;
  readonly format: FixtureFormat;
  readonly bytes: Uint8Array;
  /** `null` for a fixture that must be refused (corrupt, out of bounds, record-less). */
  readonly expected: ExpectedActivity | null;
  readonly note: string;
}

/* -------------------------------------------------------------------------- */
/* Small deterministic helpers                                                */
/* -------------------------------------------------------------------------- */

const textEncoder = new TextEncoder();

function textBytes(text: string): Uint8Array {
  return textEncoder.encode(text);
}

/** Round half-up (the DR-75 item 9 averaging rule) for non-negative values. */
function roundHalfUp(value: number): number {
  return Math.round(value);
}

function mean(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/** An instant `offsetS` seconds after `startIso`, as the stored UTC ISO-8601 form. */
function instantAfter(startIso: string, offsetS: number): string {
  return new Date(Date.parse(startIso) + offsetS * 1000).toISOString();
}

function fixture(
  id: string,
  fileName: string,
  format: FixtureFormat,
  bytes: Uint8Array,
  expected: ExpectedActivity | null,
  note: string,
): Fixture {
  return { id, fileName, format, bytes, expected, note };
}

/* -------------------------------------------------------------------------- */
/* FIT encoder                                                                */
/* -------------------------------------------------------------------------- */

/** Seconds between the Unix epoch and the FIT epoch (1989-12-31T00:00:00Z). */
const FIT_EPOCH_SECONDS = 631_065_600;

/** FIT header size byte `0x0C` (REQ-F02-1 detection magic). */
const FIT_HEADER_SIZE = 12;

/** FIT protocol version 1.0, the byte that follows the header-size byte (REQ-F02-1). */
const FIT_PROTOCOL_VERSION = 0x10;

/** FIT profile version 21.40, informational only. */
const FIT_PROFILE_VERSION = 0x085c;

/** FIT base type bytes: endian-ability bit `0x80` set for multi-byte types. */
const FIT_BASE_TYPE = {
  enum: 0x00,
  uint8: 0x02,
  uint16: 0x84,
  uint32: 0x86,
} as const;

/** The standard FIT CRC-16 table (identical to the one the pinned parser uses). */
const FIT_CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401,
  0x5000, 0x9c01, 0x8801, 0x4400,
];

function fitCrc(bytes: readonly number[], from: number, to: number): number {
  let crc = 0;
  for (let index = from; index < to; index += 1) {
    const byte = bytes[index] ?? 0;
    let tmp = FIT_CRC_TABLE[crc & 0x0f] ?? 0;
    crc = (crc >> 4) & 0x0fff;
    crc ^= tmp ^ (FIT_CRC_TABLE[byte & 0x0f] ?? 0);
    tmp = FIT_CRC_TABLE[crc & 0x0f] ?? 0;
    crc = (crc >> 4) & 0x0fff;
    crc ^= tmp ^ (FIT_CRC_TABLE[(byte >> 4) & 0x0f] ?? 0);
  }

  return crc;
}

function uint16Le(value: number): number[] {
  const v = Math.round(value) & 0xffff;
  return [v & 0xff, (v >>> 8) & 0xff];
}

function uint32Le(value: number): number[] {
  const v = Math.round(value) >>> 0;
  return [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
}

/** A FIT epoch second for a UTC ISO-8601 instant. */
function fitEpochSeconds(startIso: string, offsetS = 0): number {
  return Math.round(Date.parse(startIso) / 1000) - FIT_EPOCH_SECONDS + offsetS;
}

interface FitField {
  readonly number: number;
  readonly baseType: number;
  readonly bytes: readonly number[];
}

interface FitGroup {
  readonly localType: number;
  readonly globalNumber: number;
  /** One entry per definition-message field; `bytes.length` is the declared field size. */
  readonly fields: readonly FitField[];
  /** One entry per data message; every row must pair with `fields` in order. */
  readonly rows: readonly (readonly FitField[])[];
}

function fitEnum(number: number, value: number): FitField {
  return { number, baseType: FIT_BASE_TYPE.enum, bytes: [value & 0xff] };
}

function fitUint8(number: number, value: number): FitField {
  return { number, baseType: FIT_BASE_TYPE.uint8, bytes: [value & 0xff] };
}

function fitUint16(number: number, value: number): FitField {
  return { number, baseType: FIT_BASE_TYPE.uint16, bytes: uint16Le(value) };
}

function fitUint32(number: number, value: number): FitField {
  return { number, baseType: FIT_BASE_TYPE.uint32, bytes: uint32Le(value) };
}

/** Assemble a complete FIT file: header, definition/data messages, trailing CRC. */
function fitFile(groups: readonly FitGroup[]): number[] {
  const body: number[] = [];

  for (const group of groups) {
    body.push(
      0x40 | (group.localType & 0x0f),
      0x00,
      0x00,
      group.globalNumber & 0xff,
      (group.globalNumber >>> 8) & 0xff,
      group.fields.length,
    );

    for (const field of group.fields) {
      body.push(field.number, field.bytes.length, field.baseType);
    }

    for (const row of group.rows) {
      if (row.length !== group.fields.length) {
        throw new Error('fit fixture: row/definition mismatch');
      }

      body.push(group.localType & 0x0f);
      row.forEach((cell, index) => {
        const definition = group.fields[index];
        if (definition === undefined || cell.bytes.length !== definition.bytes.length) {
          throw new Error('fit fixture: cell/definition size mismatch');
        }
        body.push(...cell.bytes);
      });
    }
  }

  const header = [
    FIT_HEADER_SIZE,
    FIT_PROTOCOL_VERSION,
    FIT_PROFILE_VERSION & 0xff,
    (FIT_PROFILE_VERSION >>> 8) & 0xff,
    ...uint32Le(body.length),
    0x2e,
    0x46,
    0x49,
    0x54,
  ];

  const all = [...header, ...body];
  const crc = fitCrc(all, 0, all.length);
  return [...all, crc & 0xff, (crc >>> 8) & 0xff];
}

interface FitSessionSpec {
  readonly startIso: string;
  /** `total_distance`, centimeters (scale 100). */
  readonly distanceCm: number;
  /** `total_elapsed_time`, milliseconds (scale 1000). */
  readonly elapsedMs: number;
  /** `total_timer_time`, milliseconds; `null` omits the field (fallback chain). */
  readonly timerMs: number | null;
  /** `total_moving_time`, milliseconds; `null` omits the field (fallback chain). */
  readonly movingMs: number | null;
  readonly avgHr: number;
  readonly maxHr: number;
  /** `total_ascent`, meters. */
  readonly ascentM: number;
  /** Session field 18 `avg_cadence` — a bike cadence, never a step cadence (DR-75 item 8). */
  readonly bikeCadence: number | null;
  /** Session duration in whole seconds, used only for the session timestamp. */
  readonly durationS: number;
}

function sessionGroup(localType: number, spec: FitSessionSpec): FitGroup {
  const fields: FitField[] = [];
  const row: FitField[] = [];
  const push = (field: FitField): void => {
    fields.push(field);
    row.push(field);
  };

  push(fitUint32(253, fitEpochSeconds(spec.startIso, spec.durationS)));
  push(fitUint32(2, fitEpochSeconds(spec.startIso)));
  push(fitEnum(5, 1)); // sport = running
  push(fitUint32(7, spec.elapsedMs));
  if (spec.timerMs !== null) {
    push(fitUint32(8, spec.timerMs));
  }
  push(fitUint32(9, spec.distanceCm));
  push(fitUint8(16, spec.avgHr));
  push(fitUint8(17, spec.maxHr));
  if (spec.bikeCadence !== null) {
    push(fitUint8(18, spec.bikeCadence));
  }
  push(fitUint16(22, spec.ascentM));
  if (spec.movingMs !== null) {
    push(fitUint32(59, spec.movingMs));
  }

  return { localType, globalNumber: 18, fields, rows: [row] };
}

interface FitLapSpec {
  readonly startOffsetS: number;
  readonly distanceCm: number;
  readonly durationMs: number;
  readonly avgHr: number;
  readonly maxHr: number;
}

function lapGroup(localType: number, startIso: string, laps: readonly FitLapSpec[]): FitGroup {
  const fields: FitField[] = [
    fitUint32(253, 0),
    fitUint32(2, 0),
    fitUint32(7, 0),
    fitUint32(8, 0),
    fitUint32(9, 0),
    fitUint8(15, 0),
    fitUint8(16, 0),
  ];

  const rows = laps.map((lap) => [
    fitUint32(253, fitEpochSeconds(startIso, lap.startOffsetS + lap.durationMs / 1000)),
    fitUint32(2, fitEpochSeconds(startIso, lap.startOffsetS)),
    fitUint32(7, lap.durationMs),
    fitUint32(8, lap.durationMs),
    fitUint32(9, lap.distanceCm),
    fitUint8(15, lap.avgHr),
    fitUint8(16, lap.maxHr),
  ]);

  return { localType, globalNumber: 19, fields, rows };
}

interface FitRecordSpec {
  readonly offsetS: number;
  readonly distanceCm: number;
  readonly heartRate: number;
  readonly cadence: number;
}

function recordGroup(
  localType: number,
  startIso: string,
  records: readonly FitRecordSpec[],
): FitGroup {
  const fields: FitField[] = [fitUint32(253, 0), fitUint8(3, 0), fitUint8(4, 0), fitUint32(5, 0)];

  const rows = records.map((record) => [
    fitUint32(253, fitEpochSeconds(startIso, record.offsetS)),
    fitUint8(3, record.heartRate),
    fitUint8(4, record.cadence),
    fitUint32(5, record.distanceCm),
  ]);

  return { localType, globalNumber: 20, fields, rows };
}

function fileIdGroup(localType: number, startIso: string): FitGroup {
  const fields: FitField[] = [fitEnum(0, 4), fitUint32(4, 0)];
  const row: FitField[] = [fitEnum(0, 4), fitUint32(4, fitEpochSeconds(startIso))];

  return { localType, globalNumber: 0, fields, rows: [row] };
}

/* ------------------------------- FIT fixtures ------------------------------ */

/** Start instant shared by every FIT fixture. */
export const FIT_START = '2026-11-14T06:12:00.000Z';

const FIT_LAP_COUNT = 5;
const FIT_LAP_DISTANCE_M = 2_000;
const FIT_LAP_DURATION_S = 588;
const FIT_LAP_AVG_HR = [145, 150, 148, 150, 147];
const FIT_LAP_MAX_HR = [160, 165, 158, 164, 159];

/** The device-lap table the main FIT fixture carries (REQ-F02-6 / AC-F02-8). */
export const FIT_DEVICE_LAPS: readonly FixtureLap[] = Array.from(
  { length: FIT_LAP_COUNT },
  (_, i) => ({
    index: i + 1,
    distanceM: FIT_LAP_DISTANCE_M,
    durationS: FIT_LAP_DURATION_S,
    avgHr: FIT_LAP_AVG_HR[i] ?? 0,
  }),
);

const FIT_TOTAL_DISTANCE_M = FIT_LAP_COUNT * FIT_LAP_DISTANCE_M;
const FIT_TOTAL_MOVING_S = FIT_LAP_COUNT * FIT_LAP_DURATION_S;

const FIT_MAIN_GROUPS: readonly FitGroup[] = [
  fileIdGroup(0, FIT_START),
  recordGroup(
    1,
    FIT_START,
    Array.from({ length: 5 }, (_, i) => ({
      offsetS: i * 735,
      distanceCm: i * 250_000,
      heartRate: [140, 146, 152, 158, 163][i] ?? 140,
      cadence: 176,
    })),
  ),
  lapGroup(
    2,
    FIT_START,
    Array.from({ length: FIT_LAP_COUNT }, (_, i) => ({
      startOffsetS: i * FIT_LAP_DURATION_S,
      distanceCm: FIT_LAP_DISTANCE_M * 100,
      durationMs: FIT_LAP_DURATION_S * 1000,
      avgHr: FIT_LAP_AVG_HR[i] ?? 0,
      maxHr: FIT_LAP_MAX_HR[i] ?? 0,
    })),
  ),
  sessionGroup(3, {
    startIso: FIT_START,
    distanceCm: FIT_TOTAL_DISTANCE_M * 100,
    elapsedMs: 3_120_000,
    timerMs: 3_000_000,
    movingMs: FIT_TOTAL_MOVING_S * 1000,
    avgHr: 148,
    maxHr: 172,
    ascentM: 120,
    bikeCadence: null,
    durationS: FIT_TOTAL_MOVING_S,
  }),
];

const FIT_MAIN_BODY = fitFile(FIT_MAIN_GROUPS);

/** The expected activity of the main FIT fixture (device laps + records). */
export const FIT_MAIN_EXPECTED: ExpectedActivity = {
  startTime: FIT_START,
  distanceM: FIT_TOTAL_DISTANCE_M,
  movingTimeS: FIT_TOTAL_MOVING_S,
  elapsedTimeS: 3_120,
  avgHr: 148,
  maxHr: 172,
  cadence: null,
  elevationGainM: 120,
  splitSource: 'laps',
  laps: { kind: 'device', laps: FIT_DEVICE_LAPS },
};

export const FIT_MAIN: Fixture = fixture(
  'fit-main',
  'morning-run.fit',
  'fit',
  Uint8Array.from(FIT_MAIN_BODY),
  FIT_MAIN_EXPECTED,
  '5 device laps of 2 km/588 s, 5 records, session with total_moving_time (FIT happy path)',
);

/** A FIT session without `total_moving_time` (fallback 1: `total_timer_time`). */
export const FIT_NO_MOVING_TIME: Fixture = fixture(
  'fit-no-moving-time',
  'no-moving-time.fit',
  'fit',
  Uint8Array.from(
    fitFile([
      fileIdGroup(0, FIT_START),
      lapGroup(
        1,
        FIT_START,
        Array.from({ length: FIT_LAP_COUNT }, (_, i) => ({
          startOffsetS: i * FIT_LAP_DURATION_S,
          distanceCm: FIT_LAP_DISTANCE_M * 100,
          durationMs: FIT_LAP_DURATION_S * 1000,
          avgHr: FIT_LAP_AVG_HR[i] ?? 0,
          maxHr: FIT_LAP_MAX_HR[i] ?? 0,
        })),
      ),
      sessionGroup(2, {
        startIso: FIT_START,
        distanceCm: FIT_TOTAL_DISTANCE_M * 100,
        elapsedMs: 3_120_000,
        timerMs: 3_000_000,
        movingMs: null,
        avgHr: 148,
        maxHr: 172,
        ascentM: 120,
        bikeCadence: null,
        durationS: FIT_TOTAL_MOVING_S,
      }),
    ]),
  ),
  {
    ...FIT_MAIN_EXPECTED,
    movingTimeS: 3_000,
  },
  'REQ-F02-3 fallback: no total_moving_time -> total_timer_time (3000 s)',
);

/** A FIT session with neither `total_moving_time` nor `total_timer_time` (fallback 2: elapsed). */
export const FIT_ELAPSED_ONLY: Fixture = fixture(
  'fit-elapsed-only',
  'elapsed-only.fit',
  'fit',
  Uint8Array.from(
    fitFile([
      fileIdGroup(0, FIT_START),
      sessionGroup(1, {
        startIso: FIT_START,
        distanceCm: FIT_TOTAL_DISTANCE_M * 100,
        elapsedMs: 3_120_000,
        timerMs: null,
        movingMs: null,
        avgHr: 148,
        maxHr: 172,
        ascentM: 120,
        bikeCadence: null,
        durationS: 3_120,
      }),
    ]),
  ),
  {
    ...FIT_MAIN_EXPECTED,
    movingTimeS: 3_120,
    laps: { kind: 'none' },
    splitSource: 'none',
  },
  'REQ-F02-3 fallback: moving -> timer -> elapsed; no laps and no records -> laps [] (AC-F02-8)',
);

/** Session field 18 `avg_cadence` (a bike cadence) with no running cadence (DR-75 item 8). */
export const FIT_BIKE_CADENCE: Fixture = fixture(
  'fit-bike-cadence',
  'bike-cadence.fit',
  'fit',
  Uint8Array.from(
    fitFile([
      fileIdGroup(0, FIT_START),
      sessionGroup(1, {
        startIso: FIT_START,
        distanceCm: FIT_TOTAL_DISTANCE_M * 100,
        elapsedMs: 3_120_000,
        timerMs: 3_000_000,
        movingMs: FIT_TOTAL_MOVING_S * 1000,
        avgHr: 148,
        maxHr: 172,
        ascentM: 120,
        bikeCadence: 90,
        durationS: FIT_TOTAL_MOVING_S,
      }),
    ]),
  ),
  {
    ...FIT_MAIN_EXPECTED,
    cadence: null,
    laps: { kind: 'none' },
    splitSource: 'none',
  },
  'DR-75 item 8: avg_cadence 90 is a bike cadence and is never doubled into 180 spm',
);

/** Session data only: no laps, no records (AC-F02-8 `laps: []`, `splitSource: 'none'`). */
export const FIT_SESSION_ONLY: Fixture = fixture(
  'fit-session-only',
  'session-only.fit',
  'fit',
  Uint8Array.from(
    fitFile([
      fileIdGroup(0, FIT_START),
      sessionGroup(1, {
        startIso: FIT_START,
        distanceCm: 500_000,
        elapsedMs: 1_800_000,
        timerMs: 1_800_000,
        movingMs: 1_800_000,
        avgHr: 140,
        maxHr: 150,
        ascentM: 20,
        bikeCadence: null,
        durationS: 1_800,
      }),
    ]),
  ),
  {
    startTime: FIT_START,
    distanceM: 5_000,
    movingTimeS: 1_800,
    elapsedTimeS: 1_800,
    avgHr: 140,
    maxHr: 150,
    cadence: null,
    elevationGainM: 20,
    splitSource: 'none',
    laps: { kind: 'none' },
  },
  'point-less FIT session: positive distance and time but no laps and no records',
);

/** Only a `file_id` message: no session, no laps, no records (AC-F02-2 `no-records`). */
export const FIT_FILE_ID_ONLY: Fixture = fixture(
  'fit-file-id-only',
  'file-id-only.fit',
  'fit',
  Uint8Array.from(fitFile([fileIdGroup(0, FIT_START)])),
  null,
  'record-less FIT: valid header and one file_id message, nothing else -> no-records',
);

/** A FIT session whose distance is zero (AC-F02-9 distance `0` -> `corrupt`). */
export const FIT_ZERO_DISTANCE: Fixture = fixture(
  'fit-zero-distance',
  'zero-distance.fit',
  'fit',
  Uint8Array.from(
    fitFile([
      fileIdGroup(0, FIT_START),
      sessionGroup(1, {
        startIso: FIT_START,
        distanceCm: 0,
        elapsedMs: 600_000,
        timerMs: 600_000,
        movingMs: 600_000,
        avgHr: 140,
        maxHr: 150,
        ascentM: 0,
        bikeCadence: null,
        durationS: 600,
      }),
    ]),
  ),
  null,
  'out-of-bounds distance 0 (REQ-F02-8/AC-F02-9)',
);

/** The main FIT fixture with the trailing file CRC corrupted (AC-F02-5 bad CRC). */
export const FIT_BAD_CRC: Fixture = (() => {
  const bytes = Uint8Array.from(FIT_MAIN_BODY);
  bytes[bytes.length - 1] = (bytes[bytes.length - 1] ?? 0) ^ 0xff;
  bytes[bytes.length - 2] = (bytes[bytes.length - 2] ?? 0) ^ 0xff;
  return fixture(
    'fit-bad-crc',
    'bad-crc.fit',
    'fit',
    bytes,
    null,
    'valid FIT structure with a wrong trailing CRC -> corrupt',
  );
})();

/** The main FIT fixture cut in half: the declared data length no longer fits (AC-F02-5). */
export const FIT_TRUNCATED: Fixture = (() => {
  const cut = Math.floor((FIT_MAIN_BODY.length - FIT_HEADER_SIZE) / 2) + FIT_HEADER_SIZE;
  return fixture(
    'fit-truncated',
    'truncated.fit',
    'fit',
    Uint8Array.from(FIT_MAIN_BODY.slice(0, cut)),
    null,
    'header still declares the full data length, only half the body is present -> corrupt',
  );
})();

/** The main FIT fixture without its trailing CRC (AC-F02-5). */
export const FIT_MISSING_CRC: Fixture = fixture(
  'fit-missing-crc',
  'missing-crc.fit',
  'fit',
  Uint8Array.from(FIT_MAIN_BODY.slice(0, FIT_MAIN_BODY.length - 2)),
  null,
  'complete-looking FIT file with the final CRC removed -> corrupt',
);

/* -------------------------------------------------------------------------- */
/* GPX builder                                                                */
/* -------------------------------------------------------------------------- */

/** Mean Earth radius used for the GPX expected distance, in meters. */
const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in meters (the expected GPX track distance). */
function haversineM(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(aLat)) * Math.cos(toRadians(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

interface GpxPoint {
  readonly lat: number;
  readonly lon: number;
  readonly elevationM: number | null;
  readonly timeIso: string;
  readonly heartRate: number | null;
  readonly cadence: number | null;
}

interface GpxExtras {
  readonly name?: string;
  readonly description?: string;
  /** Raw markup inserted before the root element (`<!DOCTYPE …>` / `<!ENTITY …>` cases). */
  readonly prologExtra?: string;
  /** Bytes of ASCII padding comment to add inside the root (size-gate fixture). */
  readonly padBytes?: number;
  /**
   * Raw markup placed in every point's `<extensions>`: the REQ-F02-5 "unknown element" case, where
   * a plausible but unnamed measurement must be ignored rather than guessed at.
   */
  readonly unknownExtensionXml?: string;
}

function gpxPointXml(point: GpxPoint, unknownExtensionXml?: string): string {
  const parts = [`      <trkpt lat="${point.lat.toFixed(6)}" lon="${point.lon.toFixed(6)}">`];

  if (point.elevationM !== null) {
    parts.push(`        <ele>${point.elevationM.toFixed(1)}</ele>`);
  }

  parts.push(`        <time>${point.timeIso}</time>`);

  if (point.heartRate !== null || point.cadence !== null || unknownExtensionXml !== undefined) {
    parts.push('        <extensions>');
    parts.push('          <gpxtpx:TrackPointExtension>');
    if (point.heartRate !== null) {
      parts.push(`            <gpxtpx:hr>${point.heartRate}</gpxtpx:hr>`);
    }
    if (point.cadence !== null) {
      parts.push(`            <gpxtpx:cad>${point.cadence}</gpxtpx:cad>`);
    }
    parts.push('          </gpxtpx:TrackPointExtension>');
    if (unknownExtensionXml !== undefined) {
      parts.push(`          ${unknownExtensionXml}`);
    }
    parts.push('        </extensions>');
  }

  parts.push('      </trkpt>');
  return parts.join('\n');
}

function gpxDocument(points: readonly GpxPoint[], extras: GpxExtras = {}): string {
  const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>'];

  if (extras.prologExtra !== undefined) {
    lines.push(extras.prologExtra);
  }

  lines.push(
    '<gpx version="1.1" creator="synthetic-qa-fixture" xmlns="http://www.topografix.com/GPX/1/1" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">',
  );

  if (extras.padBytes !== undefined) {
    if (extras.padBytes < 7) {
      throw new Error('gpx fixture: padding must fit the comment delimiters');
    }
    lines.push(`<!--${'x'.repeat(extras.padBytes - 7)}-->`);
  }

  lines.push('  <metadata>');
  lines.push(`    <name>${extras.name ?? 'synthetic-qa-run'}</name>`);
  if (extras.description !== undefined) {
    lines.push(`    <desc>${extras.description}</desc>`);
  }
  lines.push('  </metadata>');
  lines.push('  <trk>');
  lines.push('    <name>synthetic-qa-track</name>');
  lines.push('    <type>running</type>');
  lines.push('    <trkseg>');
  for (const point of points) {
    lines.push(gpxPointXml(point, extras.unknownExtensionXml));
  }
  lines.push('    </trkseg>');
  lines.push('  </trk>');
  lines.push('</gpx>');

  return `${lines.join('\n')}\n`;
}

/**
 * The expected activity of a GPX track: distance from the great-circle track, time from the
 * first/last point, HR and cadence as half-up means of the known values, elevation as the sum of
 * positive `<ele>` deltas, and 1 km auto-splits because a GPX track carries no device laps.
 */
function gpxExpected(points: readonly GpxPoint[]): ExpectedActivity {
  const first = points[0];
  const last = points[points.length - 1];

  if (first === undefined || last === undefined) {
    throw new Error('gpx fixture: a track needs at least two points');
  }

  let distanceM = 0;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (previous === undefined || current === undefined) {
      throw new Error('gpx fixture: inconsistent point list');
    }
    distanceM += haversineM(previous.lat, previous.lon, current.lat, current.lon);
  }

  const heartRates = points.map((point) => point.heartRate).filter((value) => value !== null);
  const cadences = points.map((point) => point.cadence).filter((value) => value !== null);
  const elevations = points.map((point) => point.elevationM);

  let elevationGainM: number | null = null;
  if (elevations.every((value) => value !== null)) {
    let gain = 0;
    for (let index = 1; index < elevations.length; index += 1) {
      const previous = elevations[index - 1] ?? 0;
      const current = elevations[index] ?? 0;
      if (current > previous) {
        gain += current - previous;
      }
    }
    elevationGainM = roundHalfUp(gain);
  }

  const roundedDistanceM = roundHalfUp(distanceM);
  const splitCount = Math.ceil(roundedDistanceM / 1000);
  const partialM = roundedDistanceM - (splitCount - 1) * 1000;

  return {
    startTime: first.timeIso,
    distanceM: roundedDistanceM,
    movingTimeS: Math.round((Date.parse(last.timeIso) - Date.parse(first.timeIso)) / 1000),
    elapsedTimeS: Math.round((Date.parse(last.timeIso) - Date.parse(first.timeIso)) / 1000),
    avgHr: heartRates.length === 0 ? null : roundHalfUp(mean(heartRates)),
    maxHr: heartRates.length === 0 ? null : Math.max(...heartRates),
    cadence: cadences.length === 0 ? null : roundHalfUp(mean(cadences)),
    elevationGainM,
    splitSource: 'auto-1km',
    laps: { kind: 'auto', count: splitCount, partialM },
  };
}

function gpxFixture(
  id: string,
  fileName: string,
  points: readonly GpxPoint[],
  extras: GpxExtras,
  note: string,
): Fixture {
  return fixture(
    id,
    fileName,
    'gpx',
    textBytes(gpxDocument(points, extras)),
    gpxExpected(points),
    note,
  );
}

/* ------------------------------- GPX fixtures ------------------------------ */

export const GPX_START = '2026-11-15T07:05:00.000Z';

const GPX_RUN_POINTS: readonly GpxPoint[] = Array.from({ length: 208 }, (_, index) => ({
  lat: Number((47 + index * 0.0005).toFixed(6)),
  lon: 8.3,
  elevationM: 400 + index,
  timeIso: instantAfter(GPX_START, index * 30),
  heartRate: index % 2 === 0 ? 140 : 160,
  cadence: index % 2 === 0 ? 170 : 180,
}));

export const GPX_RUN: Fixture = gpxFixture(
  'gpx-run',
  'morning-run.gpx',
  GPX_RUN_POINTS,
  {},
  '208 points every 30 s on a meridian, gpxtpx:hr/gpxtpx:cad extensions, rising <ele> (auto-1km)',
);

/** 16 points, ~100 m apart, no device laps: 1 km splits with a partial remainder. */
export const GPX_SMALL_AUTO_SPLITS: Fixture = gpxFixture(
  'gpx-small-auto-splits',
  'auto-splits.gpx',
  Array.from({ length: 16 }, (_, index) => ({
    lat: Number((47 + index * 0.0009).toFixed(6)),
    lon: 8.3,
    elevationM: 500,
    timeIso: instantAfter('2026-11-17T06:30:00.000Z', index * 24),
    heartRate: 150,
    cadence: 176,
  })),
  {},
  'REQ-F02-6 auto-splits: two laps (1000 m + partial remainder) from cumulative points',
);

/**
 * No `<ele>` and no known HR/cadence element, but three plausible *unknown* extension measurements
 * (`gpxtpx:atemp`, `gpxtpx:cadence`, `power`) per point. REQ-F02-5 reads only the named local names,
 * so HR/cadence/elevation must stay `null`: a guessed value would be a fabricated measurement, and
 * `gpxtpx:cadence` is deliberately 999 so a guessed cadence also fails the shared `0..300` bounds.
 */
export const GPX_NO_EXTENSIONS: Fixture = gpxFixture(
  'gpx-no-extensions',
  'no-extensions.gpx',
  Array.from({ length: 3 }, (_, index) => ({
    lat: Number((47 + index * 0.0005).toFixed(6)),
    lon: 8.3,
    elevationM: null,
    timeIso: instantAfter('2026-11-18T06:00:00.000Z', index * 20),
    heartRate: null,
    cadence: null,
  })),
  {
    unknownExtensionXml:
      '<gpxtpx:atemp>25</gpxtpx:atemp><gpxtpx:cadence>999</gpxtpx:cadence><power>300</power>',
  },
  'REQ-F02-5: no named HR/cadence/elevation element and three unknown ones -> null, never guessed',
);

/** Hostile metadata: script payload and a 10 000-char string in a *well-formed* document (AC-F02-7). */
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const XSS_PAYLOAD_2 = '<svg onload="alert(1)"></svg>';
export const CONTROL_CHARS = 'a\u0000b\u001fc\u007fd';
export const LONG_HOSTILE_TEXT = `L${'x'.repeat(9_999)}`;

const HOSTILE_POINTS: readonly GpxPoint[] = Array.from({ length: 4 }, (_, index) => ({
  lat: Number((47 + index * 0.0005).toFixed(6)),
  lon: 8.3,
  elevationM: 100 + index,
  timeIso: instantAfter('2026-11-19T06:00:00.000Z', index * 20),
  heartRate: 150,
  cadence: 175,
}));

export const GPX_HOSTILE_TEXT: Fixture = gpxFixture(
  'gpx-hostile-text',
  'hostile-text.gpx',
  HOSTILE_POINTS,
  {
    name: `${XSS_PAYLOAD}${LONG_HOSTILE_TEXT}`,
    description: `${XSS_PAYLOAD_2}${LONG_HOSTILE_TEXT}`,
  },
  'AC-F02-7: well-formed file whose metadata carries a script payload and 10 000-char strings',
);

/**
 * Hostile *and* malformed metadata: control characters and a closing tag inside a text field.
 * AC-F02-7 allows either outcome (`stays data or is rejected`), so this fixture only pins the
 * rejection path's message, never a specific code.
 */
export const GPX_HOSTILE_CONTROL_CHARS: Fixture = gpxFixture(
  'gpx-hostile-control-chars',
  'hostile-control-chars.gpx',
  HOSTILE_POINTS,
  {
    name: `${CONTROL_CHARS}${XSS_PAYLOAD}</name><img src=x onerror=alert(1)>`,
    description: CONTROL_CHARS,
  },
  'AC-F02-7: control characters and an unbalanced tag in metadata (parse or reject, never echo)',
);

/** Truncated GPX document: cut in the middle of a tag (AC-F02-5 malformed XML). */
export const GPX_MALFORMED: Fixture = (() => {
  const document = gpxDocument(GPX_RUN_POINTS.slice(0, 4));
  return fixture(
    'gpx-malformed',
    'malformed.gpx',
    'gpx',
    textBytes(document.slice(0, Math.floor(document.length / 2))),
    null,
    'truncated in the middle of the document -> corrupt',
  );
})();

/** GPX with a `<!DOCTYPE` declaration: refused before parse (REQ-F02-4). */
export const GPX_DOCTYPE: Fixture = (() => {
  const points = GPX_RUN_POINTS.slice(0, 4);
  return fixture(
    'gpx-doctype',
    'doctype.gpx',
    'gpx',
    textBytes(
      gpxDocument(points, {
        prologExtra: '<!DOCTYPE gpx SYSTEM "synthetic-qa.dtd">',
      }),
    ),
    null,
    'REQ-F02-4: <!DOCTYPE before the root element -> corrupt, no DTD is ever loaded',
  );
})();

/** GPX with a lowercase `<!doctype` and an internal `<!ENTITY` (case-insensitive refusal). */
export const GPX_ENTITY_BOMB: Fixture = (() => {
  const points = GPX_RUN_POINTS.slice(0, 4);
  return fixture(
    'gpx-entity-bomb',
    'entity-bomb.gpx',
    'gpx',
    textBytes(
      gpxDocument(points, {
        prologExtra:
          '<!doctype gpx [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">]>',
      }),
    ),
    null,
    'REQ-F02-4: <!doctype/<!ENTITY, case-insensitive -> corrupt, no entity is expanded',
  );
})();

/* -------------------------------------------------------------------------- */
/* TCX builder                                                                */
/* -------------------------------------------------------------------------- */

interface TcxPoint {
  readonly timeOffsetS: number;
  readonly distanceM: number;
  readonly altitudeM: number | null;
  readonly heartRate: number | null;
  readonly cadence: number | null;
  /** Serialize HR as `<ns3:hr>` (ActivityExtension) instead of `<HeartRateBpm><Value>`. */
  readonly heartRateViaExtension?: boolean;
}

interface TcxLap {
  readonly totalTimeS: number;
  /** `null` omits `<DistanceMeters>`, i.e. the lap reports no distance (REQ-F02-6). */
  readonly distanceM: number | null;
  readonly avgHr: number | null;
  readonly maxHr: number | null;
  readonly cadence: number | null;
  readonly points: readonly TcxPoint[];
}

interface TcxExtras {
  readonly prologExtra?: string;
  readonly notes?: string;
}

function tcxNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(6)));
}

function tcxPointXml(startIso: string, point: TcxPoint): string {
  const parts = ['            <Trackpoint>'];
  parts.push(`              <Time>${instantAfter(startIso, point.timeOffsetS)}</Time>`);
  if (point.altitudeM !== null) {
    parts.push(`              <AltitudeMeters>${tcxNumber(point.altitudeM)}</AltitudeMeters>`);
  }
  parts.push(`              <DistanceMeters>${tcxNumber(point.distanceM)}</DistanceMeters>`);

  if (point.heartRate !== null) {
    if (point.heartRateViaExtension === true) {
      parts.push(
        `              <Extensions><ns3:TPX><ns3:hr>${point.heartRate}</ns3:hr></ns3:TPX></Extensions>`,
      );
    } else {
      parts.push(
        '              <HeartRateBpm>',
        `                <Value>${point.heartRate}</Value>`,
        '              </HeartRateBpm>',
      );
    }
  }

  if (point.cadence !== null) {
    parts.push(`              <Cadence>${point.cadence}</Cadence>`);
  }

  parts.push('            </Trackpoint>');
  return parts.join('\n');
}

function tcxLapXml(startIso: string, lap: TcxLap): string {
  const parts = ['        <Lap>'];
  parts.push(`          <TotalTimeSeconds>${tcxNumber(lap.totalTimeS)}</TotalTimeSeconds>`);

  if (lap.distanceM !== null) {
    parts.push(`          <DistanceMeters>${tcxNumber(lap.distanceM)}</DistanceMeters>`);
  }

  if (lap.avgHr !== null) {
    parts.push(
      '          <AverageHeartRateBpm>',
      `            <Value>${lap.avgHr}</Value>`,
      '          </AverageHeartRateBpm>',
    );
  }

  if (lap.maxHr !== null) {
    parts.push(
      '          <MaximumHeartRateBpm>',
      `            <Value>${lap.maxHr}</Value>`,
      '          </MaximumHeartRateBpm>',
    );
  }

  if (lap.cadence !== null) {
    parts.push(`          <Cadence>${lap.cadence}</Cadence>`);
  }

  parts.push('          <Intensity>Active</Intensity>');
  parts.push('          <TriggerMethod>Manual</TriggerMethod>');
  parts.push('          <Track>');
  for (const point of lap.points) {
    parts.push(tcxPointXml(startIso, point));
  }
  parts.push('          </Track>');
  parts.push('        </Lap>');

  return parts.join('\n');
}

function tcxDocument(startIso: string, laps: readonly TcxLap[], extras: TcxExtras = {}): string {
  const lines: string[] = ['<?xml version="1.0" encoding="UTF-8"?>'];

  if (extras.prologExtra !== undefined) {
    lines.push(extras.prologExtra);
  }

  lines.push(
    '<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:ns3="http://www.garmin.com/xmlschemas/ActivityExtension/v2">',
  );
  lines.push('  <Activities>');
  lines.push('    <Activity Sport="Running">');
  lines.push(`      <Id>${startIso}</Id>`);

  if (extras.notes !== undefined) {
    lines.push(`      <Notes>${extras.notes}</Notes>`);
  }

  for (const lap of laps) {
    lines.push(tcxLapXml(startIso, lap));
  }

  lines.push('    </Activity>');
  lines.push('  </Activities>');
  lines.push('</TrainingCenterDatabase>');

  return `${lines.join('\n')}\n`;
}

/** Evenly spaced trackpoints for one lap: distance from 0 to `distanceM`, time 0 to `totalTimeS`. */
function tcxPoints(options: {
  readonly pointCount: number;
  readonly distanceM: number;
  readonly totalTimeS: number;
  readonly startOffsetS: number;
  readonly distanceStartM: number;
  readonly altitudeStartM: number | null;
  readonly altitudeStepM: number;
  readonly heartRate: number | null;
  readonly cadence: number | null;
  readonly heartRateOverrides?: readonly { readonly index: number; readonly heartRate: number }[];
  readonly distanceOverrides?: readonly { readonly index: number; readonly distanceM: number }[];
  readonly heartRateViaExtension?: boolean;
}): readonly TcxPoint[] {
  return Array.from({ length: options.pointCount }, (_, index) => {
    const override = options.heartRateOverrides?.find((entry) => entry.index === index);
    const distanceOverride = options.distanceOverrides?.find((entry) => entry.index === index);
    const share = options.pointCount === 1 ? 0 : index / (options.pointCount - 1);

    return {
      timeOffsetS: options.startOffsetS + Math.round(share * options.totalTimeS),
      distanceM: distanceOverride?.distanceM ?? options.distanceStartM + share * options.distanceM,
      altitudeM:
        options.altitudeStartM === null
          ? null
          : options.altitudeStartM + index * options.altitudeStepM,
      heartRate: override?.heartRate ?? options.heartRate,
      cadence: options.cadence,
      heartRateViaExtension: options.heartRateViaExtension,
    };
  });
}

/* ------------------------------- TCX fixtures ------------------------------ */

export const TCX_START = '2026-11-16T06:00:00.000Z';

const TCX_POINTS_PER_LAP = 12;
const TCX_LAP_DISTANCE_M = 1_100;
const TCX_LAP_TIME_S = 330;
/** Per-lap `<AverageHeartRateBpm>`; lap 2 also carries the 160 bpm peak point below. */
const TCX_LAP_AVG_HR = [145, 153, 153];
const TCX_LAP_MAX_HR = [155, 160, 158];

const TCX_MAIN_LAPS: readonly TcxLap[] = TCX_LAP_AVG_HR.map((avgHr, lapIndex) => ({
  totalTimeS: TCX_LAP_TIME_S,
  distanceM: TCX_LAP_DISTANCE_M,
  avgHr,
  maxHr: TCX_LAP_MAX_HR[lapIndex] ?? 0,
  cadence: 175,
  points: tcxPoints({
    pointCount: TCX_POINTS_PER_LAP,
    distanceM: TCX_LAP_DISTANCE_M,
    totalTimeS: TCX_LAP_TIME_S,
    startOffsetS: lapIndex * TCX_LAP_TIME_S,
    distanceStartM: lapIndex * TCX_LAP_DISTANCE_M,
    // 200 m at the first point, +2 m per point, continuous across laps -> +70 m of gain.
    altitudeStartM: 200 + lapIndex * TCX_POINTS_PER_LAP * 2,
    altitudeStepM: 2,
    // Lap 2 is 152 spm on eleven points with one 160 bpm peak: both the point mean and the lap
    // element round half-up to 153, so the fixture cannot be read two ways.
    heartRate: lapIndex === 1 ? 152 : avgHr,
    cadence: 175,
    heartRateOverrides: lapIndex === 1 ? [{ index: 6, heartRate: 160 }] : [],
  }),
}));

const TCX_MAIN_DISTANCE_M = TCX_MAIN_LAPS.length * TCX_LAP_DISTANCE_M;
const TCX_MAIN_TIME_S = TCX_MAIN_LAPS.length * TCX_LAP_TIME_S;

export const TCX_DEVICE_LAPS: readonly FixtureLap[] = TCX_MAIN_LAPS.map((lap, index) => ({
  index: index + 1,
  distanceM: lap.distanceM ?? TCX_LAP_DISTANCE_M,
  durationS: lap.totalTimeS,
  avgHr: lap.avgHr,
}));

export const TCX_MAIN_EXPECTED: ExpectedActivity = {
  startTime: TCX_START,
  distanceM: TCX_MAIN_DISTANCE_M,
  movingTimeS: TCX_MAIN_TIME_S,
  elapsedTimeS: TCX_MAIN_TIME_S,
  avgHr: 150,
  maxHr: 160,
  cadence: 175,
  elevationGainM: 70,
  splitSource: 'laps',
  laps: { kind: 'device', laps: TCX_DEVICE_LAPS },
};

export const TCX_MAIN: Fixture = fixture(
  'tcx-main',
  'morning-run.tcx',
  'tcx',
  textBytes(tcxDocument(TCX_START, TCX_MAIN_LAPS)),
  TCX_MAIN_EXPECTED,
  '3 device laps of 1.1 km/330 s with <Lap> HR/cadence and trackpoints',
);

/** HR only through the `ns3:hr` activity extension: the namespace prefix is stripped to `hr`. */
export const TCX_NS3_HR: Fixture = fixture(
  'tcx-ns3-hr',
  'ns3-hr.tcx',
  'tcx',
  textBytes(
    tcxDocument(TCX_START, [
      {
        totalTimeS: 360,
        distanceM: 1_200,
        avgHr: null,
        maxHr: null,
        cadence: 176,
        points: tcxPoints({
          pointCount: 7,
          distanceM: 1_200,
          totalTimeS: 360,
          startOffsetS: 0,
          distanceStartM: 0,
          altitudeStartM: 300,
          altitudeStepM: 1,
          heartRate: 152,
          cadence: 176,
          heartRateViaExtension: true,
        }),
      },
    ]),
  ),
  {
    startTime: TCX_START,
    distanceM: 1_200,
    movingTimeS: 360,
    elapsedTimeS: 360,
    avgHr: 152,
    maxHr: 152,
    cadence: 176,
    elevationGainM: 6,
    splitSource: 'laps',
    laps: { kind: 'device', laps: [{ index: 1, distanceM: 1_200, durationS: 360, avgHr: null }] },
  },
  'REQ-F02-5: <ns3:hr> local name is known, a <Lap> without <AverageHeartRateBpm> is null',
);

/**
 * A `<Lap>` that reports no `<DistanceMeters>` at all, while the trackpoints carry a cumulative
 * distance. REQ-F02-6 makes a device lap usable only with a *positive* distance, so this lap cannot
 * become a device lap and the file must fall back to the 1 km auto-splits of its cumulative points;
 * the activity distance then comes from the same points (1500 m).
 */
export const TCX_LAP_WITHOUT_DISTANCE: Fixture = fixture(
  'tcx-lap-without-distance',
  'lap-without-distance.tcx',
  'tcx',
  textBytes(
    tcxDocument(TCX_START, [
      {
        totalTimeS: 660,
        distanceM: null,
        avgHr: 150,
        maxHr: 150,
        cadence: 175,
        points: tcxPoints({
          pointCount: 12,
          distanceM: 1_500,
          totalTimeS: 660,
          startOffsetS: 0,
          distanceStartM: 0,
          altitudeStartM: null,
          altitudeStepM: 0,
          heartRate: 150,
          cadence: 175,
        }),
      },
    ]),
  ),
  {
    startTime: TCX_START,
    distanceM: 1_500,
    movingTimeS: 660,
    elapsedTimeS: 660,
    avgHr: 150,
    maxHr: 150,
    cadence: 175,
    elevationGainM: null,
    splitSource: 'auto-1km',
    laps: { kind: 'auto', count: 2, partialM: 500 },
  },
  'REQ-F02-6: a lap without a distance is unusable, so 1 km auto-splits come from the trackpoints',
);

/**
 * A `<Lap>` that reports a **zero** distance while its trackpoints carry 1500 m. The device's own
 * total is 0 m, which the shared bounds refuse (distance `1..500 000 m`, AC-F02-9), so the file must
 * fail closed rather than publish a 0 m activity (or an activity whose distance and laps disagree).
 */
export const TCX_ZERO_DISTANCE_LAP: Fixture = fixture(
  'tcx-zero-distance-lap',
  'zero-distance-lap.tcx',
  'tcx',
  textBytes(
    tcxDocument(TCX_START, [
      {
        totalTimeS: 660,
        distanceM: 0,
        avgHr: 150,
        maxHr: 150,
        cadence: 175,
        points: tcxPoints({
          pointCount: 12,
          distanceM: 1_500,
          totalTimeS: 660,
          startOffsetS: 0,
          distanceStartM: 0,
          altitudeStartM: null,
          altitudeStepM: 0,
          heartRate: 150,
          cadence: 175,
        }),
      },
    ]),
  ),
  null,
  'AC-F02-9: the device total is 0 m, which is out of bounds -> corrupt (fail closed)',
);

const LAP_ONLY_DISTANCE_M = 100;
const LAP_ONLY_DURATION_S = 30;

/**
 * A point-less TCX with exactly `lapCount` device laps of 100 m / 30 s each: the REQ-F02-6 lap
 * boundary pair (500 usable laps vs 501 unusable ones). Nothing is inferred from trackpoints here,
 * so the fixture isolates the lap-count rule.
 */
function lapOnlyTcx(lapCount: number): Uint8Array {
  const laps: readonly TcxLap[] = Array.from({ length: lapCount }, () => ({
    totalTimeS: LAP_ONLY_DURATION_S,
    distanceM: LAP_ONLY_DISTANCE_M,
    avgHr: null,
    maxHr: null,
    cadence: null,
    points: [],
  }));

  return textBytes(tcxDocument(TCX_START, laps));
}

function deviceLapTable(lapCount: number): readonly FixtureLap[] {
  return Array.from({ length: lapCount }, (_, index) => ({
    index: index + 1,
    distanceM: LAP_ONLY_DISTANCE_M,
    durationS: LAP_ONLY_DURATION_S,
    avgHr: null,
  }));
}

/**
 * Exactly 500 device laps: REQ-F02-6 accepts `1..500` laps, so the inclusive upper bound must still
 * be read as device laps (and the shared `MAX_LAPS` schema must accept 500).
 */
export const TCX_LAP_CAP: Fixture = fixture(
  'tcx-lap-cap',
  'lap-cap.tcx',
  'tcx',
  lapOnlyTcx(500),
  {
    startTime: TCX_START,
    distanceM: 500 * LAP_ONLY_DISTANCE_M,
    movingTimeS: 500 * LAP_ONLY_DURATION_S,
    elapsedTimeS: 500 * LAP_ONLY_DURATION_S,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    splitSource: 'laps',
    laps: { kind: 'device', laps: deviceLapTable(500) },
  },
  'REQ-F02-6 boundary: exactly 500 device laps are usable (inclusive upper bound)',
);

/**
 * 501 device laps: one past the bound, so they are not device laps (REQ-F02-6) and there are no
 * trackpoints to auto-split from, so the file must yield `laps: []` / `splitSource: 'none'` instead
 * of publishing 501 laps the shared schema would refuse.
 */
export const TCX_LAPS_OVER_CAP: Fixture = fixture(
  'tcx-laps-over-cap',
  'laps-over-cap.tcx',
  'tcx',
  lapOnlyTcx(501),
  {
    startTime: TCX_START,
    distanceM: 501 * LAP_ONLY_DISTANCE_M,
    movingTimeS: 501 * LAP_ONLY_DURATION_S,
    elapsedTimeS: 501 * LAP_ONLY_DURATION_S,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    splitSource: 'none',
    laps: { kind: 'none' },
  },
  'REQ-F02-6 boundary: 501 device laps are unusable and there are no points -> laps [] / none',
);

/** Mismatched closing tag: clearly invalid XML (AC-F02-5 malformed XML). */
export const TCX_MALFORMED: Fixture = (() => {
  const document = tcxDocument(TCX_START, TCX_MAIN_LAPS.slice(0, 1));
  const broken = document.replace('</Track>', '</TrackPoint>');
  return fixture(
    'tcx-malformed',
    'malformed.tcx',
    'tcx',
    textBytes(broken),
    null,
    'mismatched closing tag -> corrupt',
  );
})();

/** TCX carrying an `<!ENTITY` declaration (mixed case): refused before parse (REQ-F02-4). */
export const TCX_ENTITY: Fixture = fixture(
  'tcx-entity',
  'entity.tcx',
  'tcx',
  textBytes(
    tcxDocument(TCX_START, TCX_MAIN_LAPS.slice(0, 1), {
      prologExtra: '<!DoCtYpE TrainingCenterDatabase [<!EnTiTy xxe "synthetic">]>',
    }),
  ),
  null,
  'REQ-F02-4: <!ENTITY in mixed case -> corrupt, no external entity is resolved',
);

/* -------------------------------------------------------------------------- */
/* Bounds fixtures (AC-F02-9, REQ-F02-8)                                     */
/* -------------------------------------------------------------------------- */

function boundsTcx(options: {
  readonly id: string;
  readonly fileName: string;
  readonly laps: readonly {
    readonly distanceM: number;
    readonly totalTimeS: number;
    readonly avgHr: number | null;
    readonly maxHr: number | null;
    readonly cadence: number | null;
    readonly altitudesM?: readonly number[];
  }[];
  readonly note: string;
  readonly expected: ExpectedActivity | null;
}): Fixture {
  const laps: readonly TcxLap[] = options.laps.map((lap, lapPosition) => {
    const altitudes = lap.altitudesM ?? [null];
    const startOffsetS = options.laps
      .slice(0, lapPosition)
      .reduce((total, previous) => total + previous.totalTimeS, 0);

    return {
      totalTimeS: lap.totalTimeS,
      distanceM: lap.distanceM,
      avgHr: lap.avgHr,
      maxHr: lap.maxHr,
      cadence: lap.cadence,
      points: altitudes.map((altitudeM, index) => ({
        timeOffsetS:
          startOffsetS +
          (altitudes.length === 1
            ? 0
            : Math.round((index / (altitudes.length - 1)) * lap.totalTimeS)),
        distanceM: altitudes.length === 1 ? 0 : (index / (altitudes.length - 1)) * lap.distanceM,
        altitudeM,
        heartRate: lap.avgHr,
        cadence: lap.cadence,
      })),
    } satisfies TcxLap;
  });

  return fixture(
    options.id,
    options.fileName,
    'tcx',
    textBytes(tcxDocument(TCX_START, laps)),
    options.expected,
    options.note,
  );
}

/** Distance at the shared cap: three laps summing to exactly 500 000 m (accepted). */
export const TCX_DISTANCE_AT_CAP: Fixture = boundsTcx({
  id: 'tcx-distance-at-cap',
  fileName: 'distance-at-cap.tcx',
  laps: [
    {
      distanceM: 200_000,
      totalTimeS: 20_000,
      avgHr: 150,
      maxHr: 160,
      cadence: 175,
      altitudesM: [100, 200],
    },
    {
      distanceM: 200_000,
      totalTimeS: 20_000,
      avgHr: 150,
      maxHr: 160,
      cadence: 175,
      altitudesM: [200, 300],
    },
    {
      distanceM: 100_000,
      totalTimeS: 10_000,
      avgHr: 150,
      maxHr: 160,
      cadence: 175,
      altitudesM: [300, 400],
    },
  ],
  note: 'boundary: distance exactly 500 000 m and elevation 300 m are inside the shared bounds',
  expected: {
    startTime: TCX_START,
    distanceM: 500_000,
    movingTimeS: 50_000,
    elapsedTimeS: 50_000,
    avgHr: 150,
    maxHr: 160,
    cadence: 175,
    elevationGainM: 300,
    splitSource: 'laps',
    laps: {
      kind: 'device',
      laps: [
        { index: 1, distanceM: 200_000, durationS: 20_000, avgHr: 150 },
        { index: 2, distanceM: 200_000, durationS: 20_000, avgHr: 150 },
        { index: 3, distanceM: 100_000, durationS: 10_000, avgHr: 150 },
      ],
    },
  },
});

/** Distance one meter past the cap: 200 000 + 200 000 + 100 001 m (AC-F02-9). */
export const TCX_DISTANCE_OVER_CAP: Fixture = boundsTcx({
  id: 'tcx-distance-over-cap',
  fileName: 'distance-over-cap.tcx',
  laps: [
    { distanceM: 200_000, totalTimeS: 20_000, avgHr: 150, maxHr: 160, cadence: 175 },
    { distanceM: 200_000, totalTimeS: 20_000, avgHr: 150, maxHr: 160, cadence: 175 },
    { distanceM: 100_001, totalTimeS: 10_000, avgHr: 150, maxHr: 160, cadence: 175 },
  ],
  note: 'AC-F02-9: distance 500 001 m is out of bounds -> corrupt',
  expected: null,
});

/** HR 300 bpm: above the shared 25..250 bound (AC-F02-9). */
export const TCX_HR_OVER_CAP: Fixture = boundsTcx({
  id: 'tcx-hr-over-cap',
  fileName: 'hr-over-cap.tcx',
  laps: [{ distanceM: 5_000, totalTimeS: 1_500, avgHr: 300, maxHr: 300, cadence: 175 }],
  note: 'AC-F02-9: HR 300 is out of bounds -> corrupt',
  expected: null,
});

/** HR exactly 250 bpm: the inclusive upper bound (accepted). */
export const TCX_HR_AT_CAP: Fixture = boundsTcx({
  id: 'tcx-hr-at-cap',
  fileName: 'hr-at-cap.tcx',
  laps: [{ distanceM: 5_000, totalTimeS: 1_500, avgHr: 250, maxHr: 250, cadence: 175 }],
  note: 'boundary: HR 250 and cadence 175 are inside the shared bounds',
  expected: {
    startTime: TCX_START,
    distanceM: 5_000,
    movingTimeS: 1_500,
    elapsedTimeS: 1_500,
    avgHr: 250,
    maxHr: 250,
    cadence: 175,
    elevationGainM: null,
    splitSource: 'laps',
    laps: { kind: 'device', laps: [{ index: 1, distanceM: 5_000, durationS: 1_500, avgHr: 250 }] },
  },
});

/** Cadence 400 spm: above the shared 0..300 bound (AC-F02-9). */
export const TCX_CADENCE_OVER_CAP: Fixture = boundsTcx({
  id: 'tcx-cadence-over-cap',
  fileName: 'cadence-over-cap.tcx',
  laps: [{ distanceM: 5_000, totalTimeS: 1_500, avgHr: 150, maxHr: 160, cadence: 400 }],
  note: 'AC-F02-9: cadence 400 is out of bounds -> corrupt',
  expected: null,
});

/** Elevation gain 10 001 m: above the shared 0..10 000 bound (AC-F02-9). */
export const TCX_ELEVATION_OVER_CAP: Fixture = boundsTcx({
  id: 'tcx-elevation-over-cap',
  fileName: 'elevation-over-cap.tcx',
  laps: [
    {
      distanceM: 1_000,
      totalTimeS: 600,
      avgHr: 150,
      maxHr: 160,
      cadence: 175,
      altitudesM: [0, 5_000, 10_001],
    },
  ],
  note: 'AC-F02-9: elevation gain 10 001 m is out of bounds -> corrupt',
  expected: null,
});

/** Elevation gain exactly 10 000 m: the inclusive upper bound (accepted). */
export const TCX_ELEVATION_AT_CAP: Fixture = boundsTcx({
  id: 'tcx-elevation-at-cap',
  fileName: 'elevation-at-cap.tcx',
  laps: [
    {
      distanceM: 1_000,
      totalTimeS: 600,
      avgHr: 150,
      maxHr: 160,
      cadence: 175,
      altitudesM: [0, 5_000, 10_000],
    },
  ],
  note: 'boundary: elevation gain exactly 10 000 m is inside the shared bounds',
  expected: {
    startTime: TCX_START,
    distanceM: 1_000,
    movingTimeS: 600,
    elapsedTimeS: 600,
    avgHr: 150,
    maxHr: 160,
    cadence: 175,
    elevationGainM: 10_000,
    splitSource: 'laps',
    laps: { kind: 'device', laps: [{ index: 1, distanceM: 1_000, durationS: 600, avgHr: 150 }] },
  },
});

/**
 * Non-finite numbers in the file: `NaN` and `Infinity` are not activity values (REQ-F02-8).
 *
 * The non-finite spelling is written into *both* the device lap distance and the final trackpoint
 * distance, so neither the lap path nor the point fallback can quietly produce a finite activity.
 */
function nonFiniteLap(distanceM: number): TcxLap {
  return {
    totalTimeS: 600,
    distanceM,
    avgHr: 150,
    maxHr: 160,
    cadence: 175,
    points: [
      { timeOffsetS: 0, distanceM: 0, altitudeM: 100, heartRate: 150, cadence: 175 },
      { timeOffsetS: 300, distanceM, altitudeM: 110, heartRate: 150, cadence: 175 },
      { timeOffsetS: 600, distanceM, altitudeM: 120, heartRate: 150, cadence: 175 },
    ],
  };
}

export const TCX_NON_FINITE: readonly Fixture[] = [
  fixture(
    'tcx-distance-nan',
    'distance-nan.tcx',
    'tcx',
    textBytes(tcxDocument(TCX_START, [nonFiniteLap(Number.NaN)])),
    null,
    'AC-F02-9: NaN distances (lap and point) -> corrupt, never a NaN field in the output',
  ),
  fixture(
    'tcx-distance-infinity',
    'distance-infinity.tcx',
    'tcx',
    textBytes(tcxDocument(TCX_START, [nonFiniteLap(Number.POSITIVE_INFINITY)])),
    null,
    'AC-F02-9: Infinity distances (lap and point) -> corrupt, never a non-finite field',
  ),
];

/* -------------------------------------------------------------------------- */
/* Fixture groups the suites iterate over                                    */
/* -------------------------------------------------------------------------- */

/** The three happy-path fixtures AC-F02-1 requires (FIT, GPX, TCX). */
export const VALID_FIXTURES: readonly Fixture[] = [FIT_MAIN, GPX_RUN, TCX_MAIN];

/** Every fixture whose parse must succeed (used by the schema and determinism sweeps). */
export const PARSABLE_FIXTURES: readonly Fixture[] = [
  FIT_MAIN,
  FIT_NO_MOVING_TIME,
  FIT_ELAPSED_ONLY,
  FIT_BIKE_CADENCE,
  FIT_SESSION_ONLY,
  GPX_RUN,
  GPX_SMALL_AUTO_SPLITS,
  GPX_NO_EXTENSIONS,
  TCX_MAIN,
  TCX_NS3_HR,
  TCX_LAP_WITHOUT_DISTANCE,
  TCX_LAP_CAP,
  TCX_LAPS_OVER_CAP,
  TCX_DISTANCE_AT_CAP,
  TCX_HR_AT_CAP,
  TCX_ELEVATION_AT_CAP,
];

/** Fixtures that must be refused because the bytes are corrupt or incomplete (AC-F02-5). */
export const CORRUPT_FIXTURES: readonly Fixture[] = [
  FIT_BAD_CRC,
  FIT_TRUNCATED,
  FIT_MISSING_CRC,
  GPX_MALFORMED,
  GPX_DOCTYPE,
  GPX_ENTITY_BOMB,
  TCX_MALFORMED,
  TCX_ENTITY,
];

/** Fixtures that must be refused because a parsed value is out of bounds (AC-F02-9). */
export const OUT_OF_BOUNDS_FIXTURES: readonly Fixture[] = [
  FIT_ZERO_DISTANCE,
  TCX_ZERO_DISTANCE_LAP,
  TCX_DISTANCE_OVER_CAP,
  TCX_HR_OVER_CAP,
  TCX_CADENCE_OVER_CAP,
  TCX_ELEVATION_OVER_CAP,
  ...TCX_NON_FINITE,
];

/** Fixtures that must be refused because they carry no records at all (AC-F02-2). */
export const NO_RECORD_FIXTURES: readonly Fixture[] = [FIT_FILE_ID_ONLY];

/* -------------------------------------------------------------------------- */
/* Size-gate fixture (AC-F02-3)                                              */
/* -------------------------------------------------------------------------- */

/**
 * The main GPX track padded with an ASCII comment so the file is *exactly* `targetBytes` long.
 * A comment is metadata, so a parser that accepts the file at the size cap must produce the
 * unpadded expected activity; the fixture therefore separates "accepted by the gate" from
 * "parsed differently".
 */
export function gpxPaddedToBytes(targetBytes: number): Fixture {
  const baseBytes = textBytes(gpxDocument(GPX_RUN_POINTS)).length;

  if (targetBytes - baseBytes < 8) {
    throw new Error(
      `gpx fixture: the base document already has ${baseBytes} bytes, cannot pad to ${targetBytes}`,
    );
  }

  // The pad line brings its own newline, so the first estimate is corrected once by the measured
  // difference. ASCII only, so character count and byte count are the same.
  let padBytes = targetBytes - baseBytes;
  let bytes = textBytes(gpxDocument(GPX_RUN_POINTS, { padBytes }));
  padBytes += targetBytes - bytes.length;
  bytes = textBytes(gpxDocument(GPX_RUN_POINTS, { padBytes }));

  if (bytes.length !== targetBytes) {
    throw new Error(
      `gpx fixture: padded document is ${bytes.length} bytes, expected ${targetBytes}`,
    );
  }

  return fixture(
    'gpx-padded',
    'padded-10mb.gpx',
    'gpx',
    bytes,
    // Padding is a comment: the expected activity is the unpadded one.
    gpxExpected(GPX_RUN_POINTS),
    `the GPX happy path padded with an ASCII comment to exactly ${targetBytes} bytes`,
  );
}

/* -------------------------------------------------------------------------- */
/* Seeded fuzz corpus (AC-F02-6)                                             */
/* -------------------------------------------------------------------------- */

export interface FuzzInput {
  readonly label: string;
  readonly fileName: string;
  readonly bytes: Uint8Array;
}

/** mulberry32: a small, fully deterministic PRNG (no `Math.random`, no seed leakage). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const FUZZ_SEED = 0x06f02;

/**
 * A deterministic mix of random bytes, header-prefixed garbage, truncations, byte mutations,
 * splices and DOCTYPE/ENTITY injections over the three valid fixtures. Exactly 240 inputs, each
 * labelled so a failure names the case without echoing bytes.
 */
export function fuzzCorpus(): readonly FuzzInput[] {
  const random = mulberry32(FUZZ_SEED);
  const fileNames = ['run.fit', 'run.gpx', 'run.tcx', 'run.bin', ''];
  const corpus: FuzzInput[] = [];
  const seeds = VALID_FIXTURES.map((fixtureItem) => ({
    fixture: fixtureItem,
    text: fixtureItem.format === 'fit' ? null : new TextDecoder().decode(fixtureItem.bytes),
  }));

  const randomBytes = (length: number): Uint8Array => {
    const bytes = new Uint8Array(length);
    for (let index = 0; index < length; index += 1) {
      bytes[index] = Math.floor(random() * 256) & 0xff;
    }
    return bytes;
  };

  const push = (label: string, fileName: string, bytes: Uint8Array): void => {
    corpus.push({ label, fileName, bytes });
  };

  // 60 pure random buffers, including the empty buffer and one-byte buffers.
  for (let index = 0; index < 60; index += 1) {
    const length = index < 4 ? index : Math.floor(random() * 2048);
    push(`random-${index}`, fileNames[index % fileNames.length] ?? 'run.fit', randomBytes(length));
  }

  // 40 buffers with a plausible 12-byte FIT header in front of random garbage.
  for (let index = 0; index < 40; index += 1) {
    const body = randomBytes(Math.floor(random() * 512));
    const header = Uint8Array.from([
      0x0c,
      0x10,
      0x5c,
      0x08,
      body.length & 0xff,
      (body.length >>> 8) & 0xff,
      0x00,
      0x00,
      0x2e,
      0x46,
      0x49,
      0x54,
    ]);
    push(`fit-header-garbage-${index}`, 'run.fit', Uint8Array.from([...header, ...body]));
  }

  // 60 truncations of the valid fixtures, including the empty prefix and length - 1.
  for (let index = 0; index < 60; index += 1) {
    const seed = seeds[index % seeds.length];
    if (seed === undefined) {
      throw new Error('fuzz fixture: missing seed fixture');
    }
    const length = index % 6 === 0 ? 0 : Math.floor(random() * seed.fixture.bytes.length);
    push(
      `truncated-${seed.fixture.id}-${index}`,
      seed.fixture.fileName,
      seed.fixture.bytes.slice(0, length),
    );
  }

  // 40 mutations of the valid fixtures: 1..8 random byte replacements.
  for (let index = 0; index < 40; index += 1) {
    const seed = seeds[index % seeds.length];
    if (seed === undefined) {
      throw new Error('fuzz fixture: missing seed fixture');
    }
    const bytes = Uint8Array.from(seed.fixture.bytes);
    const mutations = 1 + Math.floor(random() * 8);
    for (let mutation = 0; mutation < mutations; mutation += 1) {
      const position = Math.floor(random() * bytes.length);
      bytes[position] = Math.floor(random() * 256) & 0xff;
    }
    push(`mutated-${seed.fixture.id}-${index}`, seed.fixture.fileName, bytes);
  }

  // 20 DOCTYPE / ENTITY injections into the XML fixtures at pseudo-random offsets.
  const injections = [
    '<!DOCTYPE gpx SYSTEM "x.dtd">',
    '<!ENTITY lol "lol">',
    '<!doctype x [<!ENTITY a "b">]>',
    '<!EnTiTy xxe "synthetic">',
  ];
  for (let index = 0; index < 20; index += 1) {
    const xmlSeeds = seeds.filter((seed) => seed.text !== null);
    const seed = xmlSeeds[index % xmlSeeds.length];
    if (seed === undefined || seed.text === null) {
      throw new Error('fuzz fixture: missing XML seed fixture');
    }
    const injection = injections[index % injections.length] ?? injections[0] ?? '';
    const position = Math.floor(random() * seed.text.length);
    const injected = `${seed.text.slice(0, position)}${injection}${seed.text.slice(position)}`;
    push(`injected-${index}`, index % 2 === 0 ? 'run.gpx' : 'run.tcx', textBytes(injected));
  }

  // 20 splices: half of one fixture followed by half of another.
  for (let index = 0; index < 20; index += 1) {
    const a = seeds[index % seeds.length];
    const b = seeds[(index + 1) % seeds.length];
    if (a === undefined || b === undefined) {
      throw new Error('fuzz fixture: missing splice fixture');
    }
    const cutA = Math.floor(a.fixture.bytes.length / 2);
    const cutB = Math.floor(b.fixture.bytes.length / 2);
    push(
      `spliced-${index}`,
      index % 2 === 0 ? a.fixture.fileName : b.fixture.fileName,
      Uint8Array.from([...a.fixture.bytes.slice(0, cutA), ...b.fixture.bytes.slice(cutB)]),
    );
  }

  return corpus;
}
