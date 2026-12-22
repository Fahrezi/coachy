/**
 * F01 — synthetic fixtures for the Phase 06 activity write path.
 *
 * Everything here is derived from the feature card
 * (`docs/reports/phase-06/features/F01-activity-write-path-and-duplicates.md`),
 * the Phase 06 plan §Interface Contracts, `DR-74`/`DR-75`/`DR-76` and the shared
 * `Activity`/`ActivityLap` schema — never from the implementation.
 *
 * Determinism (card §Required Test Coverage): the clock (`deps`), the byte source
 * (`createActivityId`) and the timezone (`deriveLocalDate`) are injected, the
 * instant table is fixed, there is no network, no IndexedDB and no real health
 * data (AGENTS).
 */
import type { Activity, ActivityLap, Plan } from '@coach/shared';

import type { ActivityDraft } from '../../../apps/web/src/import/types';
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  SyncableRecord,
} from '../../../packages/storage/src/index';

/* -------------------------------------------------------------------------- */
/* Fixed instants, ids and digests                                            */
/* -------------------------------------------------------------------------- */

/** The injected `now` for the record envelope (REQ-F01-2). */
export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** The injected `localDate` for the record envelope (REQ-F01-2). */
export const FIXED_LOCAL_DATE = '2026-12-06';

/** Canonical ULIDs used as the injected record id and as existing-activity ids. */
export const FIXED_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** A second canonical ULID; `…FA0` < `…FAV` in code-unit order. */
export const LOWER_ID = '01ARZ3NDEKTSV4RRFFQ69G5FA0';

/** A third canonical ULID; `…FAV` < `…FAW` in code-unit order. */
export const HIGHER_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';

/** SHA-256 of the empty byte string (a published test vector). */
export const SHA256_EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

/** SHA-256 of the ASCII bytes `abc` (a published test vector). */
export const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

/**
 * A synthetic 64-hex digest used when a fixture only needs the shape.
 *
 * It deliberately carries case-bearing hex letters (`a`-`f`): an all-digit digest
 * such as `'0'.repeat(64)` has no case at all, so `OTHER_SHA256.toUpperCase()`
 * would be the digest itself and an "uppercase digest must be refused" case built
 * from it would assert nothing (see the AC-F01-2 uppercase-digest matrix in
 * `f01-activity-record.acceptance.test.ts`, which is where the bug was).
 */
export const OTHER_SHA256 = '0123456789abcdef'.repeat(4);

/** Script payloads that must stay inert data (AGENTS: free text is untrusted). */
export const XSS_PAYLOADS = [
  '<script>alert(1)</script>',
  '</script><img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  'javascript:alert(1)',
] as const;

/** Control characters that the shared text schema strips (tabs and newlines survive). */
export const CONTROL_CHAR_NOTE = 'a\u0000b\u0001c\u001b\u007fd';

/* -------------------------------------------------------------------------- */
/* Draft fixtures (REQ-F01-1, card §Interface Contract)                       */
/* -------------------------------------------------------------------------- */

/** Two synthetic laps; `index` is 1-based per `activityLapSchema`. */
export const SYNTHETIC_LAPS: ActivityLap[] = [
  { index: 1, distanceM: 1000, durationS: 300, avgHr: 146 },
  { index: 2, distanceM: 1000, durationS: 298, avgHr: 150 },
];

/** The four `ImportSource` values the draft may carry (Strava is out of Phase 6). */
export const IMPORT_SOURCES = ['manual', 'fit', 'gpx', 'tcx'] as const;

/**
 * A complete, valid draft. Every call returns a fresh object and fresh lap
 * objects, so a test can never observe another test's mutation.
 */
export function makeDraft(overrides: Partial<ActivityDraft> = {}): ActivityDraft {
  return {
    source: 'fit',
    startTime: '2026-12-06T05:30:00.000Z',
    distanceM: 10_000,
    movingTimeS: 3_000,
    elapsedTimeS: 3_120,
    avgHr: 148,
    maxHr: 172,
    cadence: 178,
    elevationGainM: 120,
    rpe: 6,
    painFlag: false,
    note: 'Steady aerobic run',
    laps: SYNTHETIC_LAPS.map((lap) => ({ ...lap })),
    fileSha256: SHA256_ABC,
    plannedSessionId: FIXED_ID,
    ...overrides,
  };
}

/** A draft whose nullable measurements are all `null` (the manual-entry shape). */
export function makeMinimalDraft(overrides: Partial<ActivityDraft> = {}): ActivityDraft {
  return makeDraft({
    source: 'manual',
    elapsedTimeS: null,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    note: null,
    laps: [],
    fileSha256: null,
    plannedSessionId: null,
    ...overrides,
  });
}

/** The injected `buildActivityRecord` dependencies (no clock read by the module). */
export function makeDeps(overrides: { id?: string; now?: string; localDate?: string } = {}): {
  id: string;
  now: string;
  localDate: string;
} {
  return {
    id: overrides.id ?? FIXED_ID,
    now: overrides.now ?? FIXED_NOW,
    localDate: overrides.localDate ?? FIXED_LOCAL_DATE,
  };
}

/* -------------------------------------------------------------------------- */
/* Activity fixtures (Phase 2 `activitySchema`, unchanged)                    */
/* -------------------------------------------------------------------------- */

/** A complete, valid `Activity`. Every call returns a fresh object. */
export function makeActivity(overrides: Partial<Activity> & { id: string }): Activity {
  return {
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    source: 'manual',
    startTime: '2026-12-06T05:30:00.000Z',
    localDate: FIXED_LOCAL_DATE,
    distanceM: 10_000,
    movingTimeS: 3_000,
    elapsedTimeS: 3_120,
    avgHr: 148,
    maxHr: 172,
    cadence: 178,
    elevationGainM: 120,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  };
}

/* -------------------------------------------------------------------------- */
/* Plan fixture (Phase 4 `planSchema`, unchanged; only read back, never written)*/
/* -------------------------------------------------------------------------- */

/** A minimal valid `Plan` (one week, one run session) for the `listPlans` arm. */
export function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: FIXED_ID,
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    templateId: 'synthetic-phase-06-template',
    version: 1,
    inputHash: 'synthetic-input-hash',
    weeks: [
      {
        weekNo: 1,
        phase: 'base',
        startDate: '2026-12-07',
        plannedKm: 30,
        isRecovery: false,
        sessions: [
          {
            id: HIGHER_ID,
            weekNo: 1,
            day: 'mon',
            date: '2026-12-07',
            slot: 'quality',
            kind: 'easy',
            title: 'Synthetic easy run',
            plannedDistanceM: 8_000,
            targets: [{ label: 'Easy', paceSecPerKm: 360 }],
            strengthTemplate: null,
            templateSessionId: null,
          },
        ],
      },
    ],
    ...overrides,
  };
}

/* -------------------------------------------------------------------------- */
/* Error helpers                                                              */
/* -------------------------------------------------------------------------- */

/** Run `run` and return whatever it threw; `undefined` when it did not throw. */
export function captureSyncThrow(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/** Run `run` and return whatever it rejected with; `undefined` when it resolved. */
export async function captureRejection(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }

  return undefined;
}

/** The raw `issues` array of an error-like value, or `[]` when it has none. */
export function rawIssuesOf(error: unknown): readonly unknown[] {
  const issues = (error as { issues?: unknown } | null | undefined)?.issues;
  return Array.isArray(issues) ? issues : [];
}

/**
 * `{ path, message }` pairs of an error-like value.
 *
 * The card fixes `issues` as `{ path, message }[]` but does not say whether the
 * path is a dotted string or an array, so a `string[]` path is joined with `.`
 * (so `['note']` and `'note'` both read `note`).
 */
export function issuesOf(error: unknown): { path: string; message: string }[] {
  return rawIssuesOf(error).map((issue) => {
    const candidate = issue as { path?: unknown; message?: unknown };
    const path = Array.isArray(candidate.path)
      ? candidate.path.map((part) => String(part)).join('.')
      : String(candidate.path ?? '');

    return { path, message: String(candidate.message ?? '') };
  });
}

/** A one-line diagnostic for a failed `safeParse` result. */
export function diagnose(result: { success: boolean; error?: unknown }): string {
  if (result.success) {
    return 'parsed';
  }

  return `issues: ${JSON.stringify(issuesOf(result.error))}`;
}

/* -------------------------------------------------------------------------- */
/* Draft schema loader (the card allows `schema.ts` as a split of `types.ts`)  */
/* -------------------------------------------------------------------------- */

/** The structural slice of the draft schema the acceptance suites use. */
export interface DraftSchema {
  safeParse(value: unknown): { success: boolean; data?: unknown; error?: unknown };
  parse(value: unknown): unknown;
}

/** The `activityDraftSchema` + `ActivityDraftError` pair, plus where it was found. */
export interface DraftApi {
  activityDraftSchema: DraftSchema;
  ActivityDraftError: typeof Error;
  modulePath: string;
}

let draftApi: Promise<DraftApi> | undefined;

/**
 * Resolve `activityDraftSchema` and `ActivityDraftError`.
 *
 * The card's §Interface Contract places both in `apps/web/src/import/types.ts`
 * and allows `apps/web/src/import/schema.ts` when the zod schema is split out
 * ("if split from `types.ts`"). Both literal specifiers are tried so the suite
 * tests behaviour, not file placement.
 */
export function loadDraftApi(): Promise<DraftApi> {
  draftApi ??= resolveDraftApi();
  return draftApi;
}

async function resolveDraftApi(): Promise<DraftApi> {
  const attempts: string[] = [];
  const candidates: { modulePath: string; load: () => Promise<Record<string, unknown>> }[] = [
    {
      modulePath: 'apps/web/src/import/types.ts',
      load: () => import('../../../apps/web/src/import/types') as Promise<Record<string, unknown>>,
    },
    {
      modulePath: 'apps/web/src/import/schema.ts',
      load: () => import('../../../apps/web/src/import/schema') as Promise<Record<string, unknown>>,
    },
  ];

  for (const candidate of candidates) {
    try {
      const loaded = await candidate.load();
      const schema = loaded.activityDraftSchema as DraftSchema | undefined;
      const draftError = loaded.ActivityDraftError as typeof Error | undefined;

      if (typeof schema?.safeParse === 'function' && typeof draftError === 'function') {
        return {
          activityDraftSchema: schema,
          ActivityDraftError: draftError,
          modulePath: candidate.modulePath,
        };
      }

      attempts.push(`${candidate.modulePath}: missing activityDraftSchema/ActivityDraftError`);
    } catch (error) {
      attempts.push(
        `${candidate.modulePath}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  throw new Error(
    `The F01 draft API (activityDraftSchema, ActivityDraftError) was not found. Tried: ${attempts.join(' | ')}`,
  );
}

/* -------------------------------------------------------------------------- */
/* Fake `StorageAdapter` double (DR-74 §C: no Dexie, no IndexedDB in tests)    */
/* -------------------------------------------------------------------------- */

/** One recorded adapter call, in order. */
export interface AdapterCall {
  readonly method: 'write' | 'list';
  readonly collection: CollectionName;
  readonly record?: SyncableRecord;
}

/** An in-memory `StorageAdapter` that records every call and can fail on demand. */
export interface FakeAdapter extends StorageAdapter {
  readonly calls: AdapterCall[];
  rows(collection: CollectionName): SyncableRecord[];
  seed(collection: CollectionName, records: readonly SyncableRecord[]): void;
  failOn(method: 'write' | 'list', error: Error): void;
  /** Forget the recorded calls and pending failures (not the seeded rows). */
  reset(): void;
}

export function createFakeAdapter(): FakeAdapter {
  const calls: AdapterCall[] = [];
  const data = new Map<CollectionName, SyncableRecord[]>();
  const failures = new Map<'write' | 'list', Error>();

  const rowsOf = (collection: CollectionName): SyncableRecord[] => data.get(collection) ?? [];

  const read = (async (collection: CollectionName, id?: string) => {
    const rows = rowsOf(collection);
    if (id === undefined) {
      return [...rows];
    }

    return rows.find((row) => row.id === id) ?? null;
  }) as StorageAdapter['read'];

  return {
    calls,
    rows: (collection: CollectionName): SyncableRecord[] => [...rowsOf(collection)],
    seed: (collection: CollectionName, records: readonly SyncableRecord[]): void => {
      data.set(collection, [...records]);
    },
    failOn: (method: 'write' | 'list', error: Error): void => {
      failures.set(method, error);
    },
    reset: (): void => {
      calls.length = 0;
      failures.clear();
    },
    read,
    write: async (collection: CollectionName, record: SyncableRecord): Promise<void> => {
      calls.push({ method: 'write', collection, record });
      const failure = failures.get('write');
      if (failure !== undefined) {
        throw failure;
      }

      data.set(collection, [...rowsOf(collection), record]);
    },
    list: async (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
      calls.push({ method: 'list', collection });
      const failure = failures.get('list');
      if (failure !== undefined) {
        throw failure;
      }

      void query;
      return [...rowsOf(collection)];
    },
    delete: async (): Promise<void> => {
      throw new Error('the activity store must not delete');
    },
    export: async (): Promise<ExportBlob> => {
      throw new Error('the activity store must not export');
    },
    import: async (): Promise<ImportResult> => {
      throw new Error('the activity store must not import');
    },
    // The store is not expected to subscribe; a no-op unsubscribe keeps the
    // interface complete without a listener parameter that would go unused.
    onChange: (): (() => void) => () => undefined,
  };
}

/** Bytes of a synthetic import file (no real health data, AGENTS). */
export function syntheticFileBytes(text = 'synthetic-activity-file'): Uint8Array {
  return new TextEncoder().encode(text);
}
