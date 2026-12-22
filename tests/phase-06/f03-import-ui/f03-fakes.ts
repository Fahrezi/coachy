/**
 * F03 — shared QA doubles for the import UI acceptance suites.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-06/features/F03-worker-upload-preview-save.md`: REQ-F03-1..9,
 * AC-F03-1..12), the Phase 06 plan §Interface Contracts, DR-74 §C (components receive
 * `ImportServices` through a context, so tests inject a fake store and a fake
 * `ParseFile`), DR-75 items 2, 6, 10 and 11, and DR-76 item 1 — never from the F03
 * implementation.
 *
 * This module is environment-neutral (no DOM, no React, no jsdom): the node-env
 * worker suites can reuse the byte fixtures, and the jsdom suites build on the
 * `f03-dom.tsx` helpers instead.
 *
 * Determinism (card §Required Test Coverage): the clock, the timezone, the byte
 * source and the adapter are all injected; there is no network, no IndexedDB, no
 * real health data and no unseeded randomness (AGENTS).
 */
import type { Activity, ActivityLap, Plan } from '@coach/shared';

import type { ActivityStore } from '../../../apps/web/src/import/activityStore';
import { parseActivityFile } from '../../../apps/web/src/import/parse';
import type { ParsedActivity } from '../../../apps/web/src/import/parse';
import type { ImportServices } from '../../../apps/web/src/import/services';
import type { ActivityDraft } from '../../../apps/web/src/import/types';
import type { ParseFile } from '../../../apps/web/src/import/workerClient';

/* -------------------------------------------------------------------------- */
/* Fixed clock, timezone and pinned limits                                    */
/* -------------------------------------------------------------------------- */

/** The injected `now()` instant (a UTC ISO-8601 instant with milliseconds). */
export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** The injected IANA timezone (DR-75 item 6: an explicit zone, never the process `TZ`). */
export const FIXED_TIME_ZONE = 'Asia/Jakarta';

/**
 * The upload gate from the card / build plan: 10 MiB, expressed independently of
 * the parser module so a wrong limit in `MAX_IMPORT_BYTES` cannot hide here.
 */
export const TEN_MIB = 10 * 1024 * 1024;

/** `Asia/Jakarta` is UTC+7 all year, so the two fixed instants below are exact. */
export const GPX_START_UTC = '2026-11-15T07:05:00.000Z';
export const GPX_START_LOCAL_INPUT = '2026-11-15T14:05';
export const GPX_LOCAL_DATE = '2026-11-15';

/** A ULID: 26 Crockford base-32 characters (the id the panel mints). */
export const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

/* -------------------------------------------------------------------------- */
/* Synthetic parsed-activity fixtures                                         */
/* -------------------------------------------------------------------------- */

/** Two synthetic device laps (`index` is 1-based per `activityLapSchema`). */
export const SYNTHETIC_LAPS: ActivityLap[] = [
  { index: 1, distanceM: 1_000, durationS: 300, avgHr: 146 },
  { index: 2, distanceM: 1_000, durationS: 298, avgHr: 150 },
];

/**
 * A complete `ParsedActivity` used where the suite needs *a* parsed file but not a
 * real one (the size gate, the busy state): synthetic values only, never a device
 * export (AGENTS).
 */
export function syntheticParsed(overrides: Partial<ParsedActivity> = {}): ParsedActivity {
  return {
    source: 'gpx',
    startTime: GPX_START_UTC,
    distanceM: 11_509,
    movingTimeS: 6_210,
    elapsedTimeS: 6_210,
    avgHr: 150,
    maxHr: 160,
    cadence: 175,
    elevationGainM: 207,
    laps: autoSplitLaps(11_509),
    splitSource: 'auto-1km',
    ...overrides,
  };
}

/**
 * The 1 km auto-split table for a distance (DR-75 item 7): whole 1 000 m laps plus a
 * final partial lap when the remainder is at least 1 m.
 */
export function autoSplitLaps(distanceM: number): ActivityLap[] {
  const laps: ActivityLap[] = [];
  let remaining = Math.round(distanceM);
  let index = 1;

  while (remaining > 0) {
    const distance = Math.min(1_000, remaining);
    laps.push({
      index,
      distanceM: distance,
      durationS: Math.max(1, Math.round(distance / 2)),
      avgHr: null,
    });
    remaining -= distance;
    index += 1;
  }

  return laps;
}

/* -------------------------------------------------------------------------- */
/* The real parser as a `ParseFile` (the worker is the only thing replaced)    */
/* -------------------------------------------------------------------------- */

/**
 * `parseActivityFile` behind the `ParseFile` signature.
 *
 * jsdom has no `Worker` (DR-74 §C), so the suites inject the pure parser directly:
 * everything the panel does with the parsed result is exercised for real, and the
 * worker boundary itself is covered by `f03-worker-*` with a fake worker double.
 */
export const realParseFile: ParseFile = async (fileName, bytes) =>
  parseActivityFile(fileName, bytes);

/* -------------------------------------------------------------------------- */
/* Fake `ParseFile`                                                           */
/* -------------------------------------------------------------------------- */

/** One recorded `parseFile` call. */
export interface ParseCall {
  readonly fileName: string;
  readonly bytes: Uint8Array;
}

/** A recording `ParseFile` with a scripted answer queue. */
export interface FakeParseFile {
  readonly parseFile: ParseFile;
  readonly calls: ParseCall[];
  queueResult(parsed: ParsedActivity): void;
  queueError(error: unknown): void;
  reset(): void;
}

/**
 * A `ParseFile` double that records every call.
 *
 * Each call consumes one queued answer (a result or a thrown error, in order); with
 * an empty queue it falls back to `fallback`, which defaults to the real pure parser
 * so an unscripted test still exercises real parse behaviour.
 */
export function createFakeParseFile(fallback: ParseFile = realParseFile): FakeParseFile {
  const calls: ParseCall[] = [];
  const queue: ({ ok: true; value: ParsedActivity } | { ok: false; error: unknown })[] = [];

  const parseFile: ParseFile = async (fileName, bytes) => {
    calls.push({ fileName, bytes: Uint8Array.from(bytes) });

    const next = queue.shift();
    if (next !== undefined) {
      if (!next.ok) {
        throw next.error;
      }
      return next.value;
    }

    return fallback(fileName, bytes);
  };

  return {
    parseFile,
    calls,
    queueResult: (parsed: ParsedActivity): void => {
      queue.push({ ok: true, value: parsed });
    },
    queueError: (error: unknown): void => {
      queue.push({ ok: false, error });
    },
    reset: (): void => {
      calls.length = 0;
      queue.length = 0;
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Fake `ActivityStore`                                                       */
/* -------------------------------------------------------------------------- */

/** A recording, fail-on-demand `ActivityStore` (no adapter, no Dexie, DR-74 §C). */
export interface FakeActivityStore extends ActivityStore {
  /** Every recorded `listActivities`/`saveActivity`/`listPlans` call, in order. */
  readonly calls: string[];
  /** Every `saveActivity` argument, including the ones that were then rejected. */
  readonly attempts: Activity[];
  /** The rows that are actually stored (a rejected write stores nothing). */
  readonly records: Activity[];
  failNextSave(error: Error): void;
  failNextList(error: Error): void;
}

export function createFakeActivityStore(seed: readonly Activity[] = []): FakeActivityStore {
  const calls: string[] = [];
  const attempts: Activity[] = [];
  const records: Activity[] = seed.map((record) => ({ ...record }));
  const saveFailures: Error[] = [];
  const listFailures: Error[] = [];

  return {
    calls,
    attempts,
    records,
    failNextSave: (error: Error): void => {
      saveFailures.push(error);
    },
    failNextList: (error: Error): void => {
      listFailures.push(error);
    },
    async listActivities(): Promise<Activity[]> {
      calls.push('listActivities');
      const failure = listFailures.shift();
      if (failure !== undefined) {
        throw failure;
      }

      return records.map((record) => ({ ...record }));
    },
    async saveActivity(activity: Activity): Promise<void> {
      calls.push('saveActivity');
      attempts.push({ ...activity });

      const failure = saveFailures.shift();
      if (failure !== undefined) {
        throw failure;
      }

      records.push({ ...activity });
    },
    async listPlans(): Promise<Plan[]> {
      calls.push('listPlans');
      return [];
    },
  };
}

/* -------------------------------------------------------------------------- */
/* The injected service bundle                                                */
/* -------------------------------------------------------------------------- */

export interface ImportHarness {
  readonly services: ImportServices;
  readonly store: FakeActivityStore;
  readonly parser: FakeParseFile;
}

export interface HarnessOptions {
  readonly seed?: readonly Activity[];
  readonly now?: () => string;
  readonly timeZone?: string;
  readonly parser?: FakeParseFile;
  readonly store?: FakeActivityStore;
}

/** Build the `ImportServices` bundle the panel is given, plus its doubles. */
export function createHarness(options: HarnessOptions = {}): ImportHarness {
  const store = options.store ?? createFakeActivityStore(options.seed ?? []);
  const parser = options.parser ?? createFakeParseFile();

  return {
    store,
    parser,
    services: {
      store,
      parseFile: parser.parseFile,
      now: options.now ?? ((): string => FIXED_NOW),
      timeZone: options.timeZone ?? FIXED_TIME_ZONE,
    },
  };
}

/** The same bundle with the real pure parser injected (the worker is the only fake). */
export function createRealParseHarness(options: HarnessOptions = {}): ImportHarness {
  return createHarness({ ...options, parser: createFakeParseFile(realParseFile) });
}

/* -------------------------------------------------------------------------- */
/* Draft helpers                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The draft the preview must submit for an unedited parsed file (REQ-F03-5/6):
 * the parsed measurements, the parsed source, `fileSha256: null` and
 * `plannedSessionId: null` (the panel owns the digest, F04 owns the link).
 */
export function draftFromParsed(
  parsed: ParsedActivity,
  overrides: Partial<ActivityDraft> = {},
): ActivityDraft {
  return {
    source: parsed.source,
    startTime: parsed.startTime,
    distanceM: parsed.distanceM,
    movingTimeS: parsed.movingTimeS,
    elapsedTimeS: parsed.elapsedTimeS,
    avgHr: parsed.avgHr,
    maxHr: parsed.maxHr,
    cadence: parsed.cadence,
    elevationGainM: parsed.elevationGainM,
    rpe: null,
    painFlag: false,
    note: null,
    laps: parsed.laps.map((lap) => ({ ...lap })),
    fileSha256: null,
    plannedSessionId: null,
    ...overrides,
  };
}
