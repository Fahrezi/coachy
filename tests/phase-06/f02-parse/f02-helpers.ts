/**
 * F02 — shared acceptance helpers for the FIT / GPX / TCX parser suites.
 *
 * Every helper is written from the feature card
 * (`docs/reports/phase-06/features/F02-fit-gpx-tcx-parsers.md`) and DR-75 item 11, never from the
 * implementation:
 * - only `ImportError` may escape with `code` in the four documented values (REQ-F02-9);
 * - the message is bounded (<= 200 characters) and carries no file content, file name, URL, XML
 *   snippet or record value;
 * - distance/time tolerances come from the phase acceptance criterion (1 %, never widened);
 * - laps follow REQ-F02-6 / DR-75 item 7 (device laps win, else 1 km auto-splits, else `[]`).
 */
import { expect } from 'vitest';

import { ImportError } from '../../../apps/web/src/import/parse/index';

import type { ExpectedLaps, Fixture } from '../../fixtures/phase-06/activity-files';
import {
  LONG_HOSTILE_TEXT,
  XSS_PAYLOAD,
  XSS_PAYLOAD_2,
} from '../../fixtures/phase-06/activity-files';

/** The four documented `ImportError` codes (REQ-F02-2, REQ-F02-9, DR-75 item 11). */
export const ERROR_CODES = ['too-large', 'unsupported-format', 'corrupt', 'no-records'] as const;

/** The lap shape the shared `ActivityLap` contract requires (REQ-F02-6). */
export interface ResultLap {
  readonly index: number;
  readonly distanceM: number;
  readonly durationS: number;
  readonly avgHr: number | null;
}

/** The `ParsedActivity` slice the suites assert on (card §Interface Contract). */
export interface ResultActivity {
  readonly source: 'fit' | 'gpx' | 'tcx';
  readonly startTime: string;
  readonly distanceM: number;
  readonly movingTimeS: number;
  readonly elapsedTimeS: number | null;
  readonly avgHr: number | null;
  readonly maxHr: number | null;
  readonly cadence: number | null;
  readonly elevationGainM: number | null;
  readonly laps: readonly ResultLap[];
  readonly splitSource: 'laps' | 'auto-1km' | 'none';
}

/** Run `run` and return whatever it threw; `undefined` when it returned normally. */
export function captureThrow<T>(run: () => T): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/** The outcome of one parser call: the returned value *or* the thrown error, never both. */
export interface Outcome<T> {
  readonly threw: boolean;
  readonly value: T | undefined;
  readonly error: unknown;
}

/**
 * Capture both halves of a call — the suites that assert on a *successful* parse must not lose the
 * returned activity, so this is the helper for anything that may legitimately return.
 */
export function captureOutcome<T>(run: () => T): Outcome<T> {
  try {
    return { threw: false, value: run(), error: undefined };
  } catch (error) {
    return { threw: true, value: undefined, error };
  }
}

/** A one-line description of a thrown value that never echoes fixture content. */
export function describeThrown(error: unknown): string {
  if (error instanceof Error) {
    return `${error.constructor.name}: ${error.message}`;
  }

  return Object.prototype.toString.call(error);
}

/**
 * Assert `error` is a typed `ImportError` whose `code` is one of `codes` (default: every documented
 * code). Returns the narrowed error so a caller can inspect `message`.
 */
export function expectImportError(
  error: unknown,
  codes: readonly string[] = ERROR_CODES,
): ImportError {
  expect(error, 'expected the parser to throw').toBeDefined();
  expect(error, 'only ImportError may escape the parsers (REQ-F02-8/9)').toBeInstanceOf(
    ImportError,
  );
  expect(error).toBeInstanceOf(Error);

  const importError = error as ImportError;
  expect(ERROR_CODES, `code "${String(importError.code)}" is not documented`).toContain(
    importError.code,
  );
  expect(
    codes,
    `expected code ${codes.join(' | ')}, received "${String(importError.code)}"`,
  ).toContain(importError.code);
  expect(typeof importError.message, 'ImportError must carry a message').toBe('string');

  return importError;
}

/**
 * Tokens that must never be echoed into an error message (REQ-F02-9, AC-F02-7).
 *
 * Only *file* names (with extension) and payload fragments: a message is allowed to say
 * "truncated" or "malformed" in English, it is not allowed to repeat what the file contained or
 * what it was called.
 */
export const ECHO_TOKENS: readonly string[] = [
  'morning-run.fit',
  'no-moving-time.fit',
  'elapsed-only.fit',
  'bike-cadence.fit',
  'session-only.fit',
  'file-id-only.fit',
  'zero-distance.fit',
  'bad-crc.fit',
  'truncated.fit',
  'missing-crc.fit',
  'morning-run.gpx',
  'auto-splits.gpx',
  'no-extensions.gpx',
  'hostile-text.gpx',
  'hostile-control-chars.gpx',
  'malformed.gpx',
  'doctype.gpx',
  'entity-bomb.gpx',
  'morning-run.tcx',
  'ns3-hr.tcx',
  'lap-without-distance.tcx',
  'zero-distance-lap.tcx',
  'malformed.tcx',
  'entity.tcx',
  'distance-at-cap.tcx',
  'distance-over-cap.tcx',
  'hr-over-cap.tcx',
  'hr-at-cap.tcx',
  'cadence-over-cap.tcx',
  'elevation-over-cap.tcx',
  'elevation-at-cap.tcx',
  'distance-nan.tcx',
  'distance-infinity.tcx',
  'padded-10mb.gpx',
  'synthetic-qa',
  XSS_PAYLOAD,
  XSS_PAYLOAD_2,
  'alert(1)',
  '/etc/passwd',
  LONG_HOSTILE_TEXT.slice(0, 32),
];

/**
 * Assert the DR-75 item 11 / REQ-F02-9 message contract: non-empty, at most 200 characters, no
 * control characters, no XML prolog/DOCTYPE/ENTITY snippet and none of `forbidden`.
 */
export function expectBoundedMessage(error: unknown, forbidden: readonly string[] = []): string {
  const message = (error as { message?: unknown } | null | undefined)?.message;
  expect(typeof message, 'ImportError must expose a string message').toBe('string');

  const text = String(message);
  expect(text.length, 'the message must not be empty').toBeGreaterThan(0);
  expect(text.length, `message longer than 200 characters: ${text.length}`).toBeLessThanOrEqual(
    200,
  );
  expect(text, 'message must not carry control characters').not.toMatch(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u,
  );
  expect(text, 'message must not carry an XML prolog snippet').not.toContain('<?xml');
  expect(text.toLowerCase(), 'message must not carry a DOCTYPE snippet').not.toContain('<!doctype');
  expect(text.toLowerCase(), 'message must not carry an ENTITY snippet').not.toContain('<!entity');

  for (const token of [...ECHO_TOKENS, ...forbidden]) {
    expect(text, `message echoes "${token}"`).not.toContain(token);
  }

  return text;
}

/**
 * Assert `actual` is within `ratio` of `expected` (the phase acceptance band: 1 % for distance and
 * time, never widened — card AC-F02-1).
 */
export function expectWithinPercent(
  actual: number,
  expected: number,
  label: string,
  ratio = 0.01,
): void {
  expect(Number.isFinite(actual), `${label}: expected a finite number, received ${actual}`).toBe(
    true,
  );
  const tolerance = Math.abs(expected) * ratio;
  expect(
    Math.abs(actual - expected),
    `${label}: ${actual} vs expected ${expected} (tolerance ${tolerance} = ${ratio * 100} %)`,
  ).toBeLessThanOrEqual(tolerance);
}

/** Assert `value` is an integer number (REQ-F02-7 rounding) or `null`. */
export function expectIntegerOrNull(value: number | null, label: string): void {
  if (value === null) {
    return;
  }

  expect(Number.isInteger(value), `${label}: ${value} must be an integer or null`).toBe(true);
}

/**
 * Assert the whole lap contract (REQ-F02-6, AC-F02-8):
 * - `device`: exact index/distance/duration/avg HR;
 * - `auto`: index ascending from 1, one 1 km lap per full kilometer, a final partial split inside
 *   the 1 % distance band, and never more than 500 laps;
 * - `none`: `[]`.
 */
export function expectLaps(
  laps: readonly ResultLap[],
  expected: ExpectedLaps,
  options: { readonly toleranceM?: number } = {},
): void {
  if (expected.kind === 'none') {
    expect(laps).toEqual([]);
    return;
  }

  if (expected.kind === 'device') {
    expect(laps.map((lap) => ({ ...lap }))).toStrictEqual(expected.laps.map((lap) => ({ ...lap })));
    return;
  }

  expect(laps.length, `expected ${expected.count} 1 km auto-splits`).toBe(expected.count);
  expect(laps.length).toBeLessThanOrEqual(500);

  laps.forEach((lap, position) => {
    const label = `lap ${position + 1}`;
    expect(lap.index, `${label}: index must ascend from 1`).toBe(position + 1);
    expect(Number.isInteger(lap.distanceM), `${label}: distance must be whole meters`).toBe(true);
    expect(lap.distanceM, `${label}: distance must be positive`).toBeGreaterThan(0);
    expect(Number.isInteger(lap.durationS), `${label}: duration must be whole seconds`).toBe(true);
    expect(lap.durationS, `${label}: duration must not be negative`).toBeGreaterThanOrEqual(0);

    if (position < laps.length - 1) {
      expect(lap.distanceM, `${label}: a full auto-split is exactly 1000 m`).toBe(1000);
    }
  });

  const lastLap = laps[laps.length - 1];
  if (lastLap === undefined) {
    throw new Error('expected at least one auto-split lap');
  }

  // The final partial split is included when it is greater than zero (REQ-F02-6).
  expect(lastLap.distanceM, 'the final partial split must be smaller than 1 km').toBeLessThan(1000);

  const toleranceM = options.toleranceM ?? expected.partialM * 0.01;
  expect(
    Math.abs(lastLap.distanceM - expected.partialM),
    `the final partial split is ${lastLap.distanceM} m, expected about ${expected.partialM} m ` +
      `(tolerance ${toleranceM} m)`,
  ).toBeLessThanOrEqual(toleranceM);
}

/** A short, byte-free label for a fixture inside assertion messages. */
export function fixtureLabel(fixture: Fixture): string {
  return `${fixture.format} fixture "${fixture.id}"`;
}

/** Compare two byte arrays without allocating a string. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }

  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) {
      return false;
    }
  }

  return true;
}
