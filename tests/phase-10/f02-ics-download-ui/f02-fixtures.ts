/**
 * Phase 10 F02 — deterministic fixtures for the `.ics` download UI acceptance suite
 * (DR-120, DR-122, DR-123).
 *
 * Fixed dates, fixed ULIDs, one injected instant: no host clock, no randomness, no
 * network, no filesystem. Every expected file is recomputed through the F01
 * `buildPlanIcs` oracle from `@coach/planner` — nothing is copied out of the F02
 * implementation under test.
 */
import { buildPlanIcs, type PlanIcsResult, type PlanIcsSessionTimes } from '@coach/planner';
import {
  planSchema,
  userSettingsSchema,
  type Plan,
  type PlannedSession,
  type UserSettings,
} from '@coach/shared';

import type { AppServices } from '../../../apps/web/src/app/services';
import type { ImportServices } from '../../../apps/web/src/import/services';
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  SyncableRecord,
} from '../../../packages/storage/src/index';

/** Injected clock instant for `services.now()` and the ICS `DTSTAMP`. */
export const NOW = '2026-12-24T05:15:00.000Z';
/** `NOW` as the ICS basic UTC stamp (`YYYYMMDDTHHMMSSZ`). */
export const NOW_BASIC_UTC = '20261224T051500Z';
export const SEED_TIME = '2026-11-01T05:00:00.000Z';

export const STORED_ZONE = 'Asia/Jakarta';
export const FALLBACK_ZONE = 'UTC';

/** The Phase 2 / DR-122 session-time defaults that apply with no stored settings. */
export const DEFAULT_TIMES: PlanIcsSessionTimes = Object.freeze({
  quality: '05:30',
  long: '05:00',
  strength: '18:00',
});

/** Distinct stored times so a slot/time mix-up cannot pass unnoticed. */
export const CUSTOM_TIMES: PlanIcsSessionTimes = Object.freeze({
  quality: '06:15',
  long: '05:45',
  strength: '19:30',
});

export const ICS_FILENAME = 'running-coach-plan.ics';
export const ICS_MIME = 'text/calendar;charset=utf-8';

export const XSS_IMG = '<img src=x onerror=alert(1)>';
export const XSS_SCRIPT = '</script><script>alert(1)</script>';
export const XSS_CONTROL = 'line\r\nbreak';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-character ULID from a numeric index (fixture helper only). */
export function ulid(index: number): string {
  let remaining = index;
  let suffix = '';

  for (let position = 0; position < 5; position += 1) {
    suffix = ALPHABET[remaining % 32] + suffix;
    remaining = Math.floor(remaining / 32);
  }

  return `01ARZ3NDEKTSV4RRFFQ69${suffix}`;
}

export function addDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00.000Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

export const PLAN_ID = ulid(1);
export const OLD_PLAN_ID = ulid(2);
export const SETTINGS_ID = ulid(500);
export const LONG_SESSION_ID = ulid(103);
export const QUALITY_SESSION_ID = ulid(101);
export const STRENGTH_SESSION_ID = ulid(102);

function session(
  index: number,
  overrides: Partial<PlannedSession> & Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: ulid(index),
    weekNo: 1,
    day: 'tue',
    date: '2026-12-01',
    slot: 'quality',
    kind: 'interval',
    title: 'Week 1 intervals',
    plannedDistanceM: 8_000,
    targets: [{ label: 'interval', paceSecPerKm: 300 }],
    strengthTemplate: null,
    templateSessionId: null,
    ...overrides,
  };
}

/** A raw two-week plan object before schema validation. */
function rawPlan(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: PLAN_ID,
    schemaVersion: 1,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    deletedAt: null,
    templateId: 'marathon-2day-v1',
    version: 2,
    inputHash: 'qa-phase-10-f02-input-hash',
    weeks: [
      {
        weekNo: 1,
        phase: 'base',
        startDate: '2026-11-30',
        plannedKm: 20,
        isRecovery: false,
        sessions: [
          session(101, {
            id: QUALITY_SESSION_ID,
            weekNo: 1,
            day: 'tue',
            date: '2026-12-01',
            slot: 'quality',
            kind: 'interval',
            title: 'Week 1 intervals',
            plannedDistanceM: 8_000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
          }),
          session(102, {
            id: STRENGTH_SESSION_ID,
            weekNo: 1,
            day: 'thu',
            date: '2026-12-03',
            slot: 'strength',
            kind: 'strength',
            title: 'Strength session A',
            plannedDistanceM: 0,
            targets: [],
            strengthTemplate: 'A',
          }),
          session(103, {
            id: LONG_SESSION_ID,
            weekNo: 1,
            day: 'sat',
            date: '2026-12-05',
            slot: 'long',
            kind: 'long',
            title: 'Week 1 long run',
            plannedDistanceM: 12_000,
            targets: [{ label: 'easy', paceSecPerKm: 420 }],
          }),
        ],
      },
      {
        weekNo: 2,
        phase: 'build',
        startDate: '2026-12-07',
        plannedKm: 24,
        isRecovery: false,
        sessions: [
          session(104, {
            weekNo: 2,
            day: 'tue',
            date: '2026-12-08',
            slot: 'quality',
            kind: 'interval',
            title: 'Week 2 intervals',
            plannedDistanceM: 8_000,
            targets: [{ label: 'interval', paceSecPerKm: 300 }],
          }),
          session(105, {
            weekNo: 2,
            day: 'sat',
            date: '2026-12-12',
            slot: 'long',
            kind: 'long',
            title: 'Week 2 long run',
            plannedDistanceM: 16_000,
            targets: [{ label: 'easy', paceSecPerKm: 420 }],
          }),
        ],
      },
    ],
    ...overrides,
  };
}

/** The default two-week, five-session plan (schema-validated). */
export function makePlan(overrides: Record<string, unknown> = {}): Plan {
  return planSchema.parse(rawPlan(overrides));
}

/** A one-week, one-session plan boundary. */
export function makeSingleSessionPlan(): Plan {
  return planSchema.parse(
    rawPlan({
      id: ulid(11),
      weeks: [
        {
          weekNo: 1,
          phase: 'base',
          startDate: '2026-11-30',
          plannedKm: 8,
          isRecovery: false,
          sessions: [
            session(111, {
              day: 'tue',
              date: '2026-12-01',
              slot: 'quality',
              title: 'Only quality session',
              plannedDistanceM: 8_000,
              targets: [{ label: 'interval', paceSecPerKm: 300 }],
            }),
          ],
        },
      ],
    }),
  );
}

/** A multi-week plan with two sessions per week (week count 4 → 8 events). */
export function makeManyWeekPlan(weekCount = 4): Plan {
  const weeks = Array.from({ length: weekCount }, (_, index) => {
    const weekNo = index + 1;
    const startDate = addDays('2026-11-30', index * 7);

    return {
      weekNo,
      phase: weekNo <= 2 ? 'base' : 'build',
      startDate,
      plannedKm: 15,
      isRecovery: false,
      sessions: [
        session(300 + index * 2, {
          id: ulid(300 + index * 2),
          weekNo,
          day: 'tue',
          date: addDays(startDate, 1),
          slot: 'quality',
          title: `Week ${weekNo} intervals`,
          plannedDistanceM: 8_000,
          targets: [{ label: 'interval', paceSecPerKm: 300 }],
        }),
        session(301 + index * 2, {
          id: ulid(301 + index * 2),
          weekNo,
          day: 'sat',
          date: addDays(startDate, 5),
          slot: 'long',
          title: `Week ${weekNo} long run`,
          plannedDistanceM: 12_000,
          targets: [{ label: 'easy', paceSecPerKm: 420 }],
        }),
      ],
    };
  });

  return planSchema.parse(rawPlan({ id: ulid(12), weeks }));
}

/** A schema-valid stored settings record with the custom times and stored zone. */
export function makeSettings(overrides: Partial<UserSettings> = {}): UserSettings {
  return userSettingsSchema.parse({
    id: SETTINGS_ID,
    schemaVersion: 1,
    createdAt: SEED_TIME,
    updatedAt: SEED_TIME,
    deletedAt: null,
    timezone: STORED_ZONE,
    units: 'metric',
    defaultSessionTimes: { ...CUSTOM_TIMES },
    ai: { enabled: false, monthlyCallBudget: 20 },
    ...overrides,
  });
}

/** Rename one session (untrusted free text passed through to the generated file). */
export function renameSession(plan: Plan, id: string, title: string): Plan {
  return planSchema.parse({
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      sessions: week.sessions.map((current) =>
        current.id === id ? { ...current, title } : current,
      ),
    })),
  });
}

/* -------------------------------------------------------------------------- */
/* AppServices / StorageAdapter double                                        */
/* -------------------------------------------------------------------------- */

export interface ListCall {
  readonly collection: string;
  readonly query?: ListQuery;
}

export interface MemoryAdapter {
  readonly adapter: StorageAdapter;
  readonly writes: { readonly collection: string; readonly record: unknown }[];
  readonly deletes: { readonly collection: string; readonly id: string }[];
  readonly lists: ListCall[];
  seed(collection: CollectionName, record: unknown): void;
  rows(collection: CollectionName): unknown[];
  setGate(gate: Promise<void> | null): void;
  setFail(predicate: ((collection: string) => boolean) | null): void;
  listCount(collection: CollectionName): number;
}

export interface MemoryAdapterOptions {
  readonly plans?: readonly unknown[];
  readonly settings?: readonly unknown[];
  readonly activities?: readonly unknown[];
  readonly runReviews?: readonly unknown[];
  readonly strengthReviews?: readonly unknown[];
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** A recording in-memory `StorageAdapter` double; no Dexie, no IndexedDB. */
export function createMemoryAdapter(options: MemoryAdapterOptions = {}): MemoryAdapter {
  const storage = new Map<string, unknown[]>();
  const writes: MemoryAdapter['writes'] = [];
  const deletes: MemoryAdapter['deletes'] = [];
  const lists: ListCall[] = [];
  let gate: Promise<void> | null = null;
  let fail: ((collection: string) => boolean) | null = null;

  for (const [collection, records] of Object.entries(options)) {
    if (Array.isArray(records)) {
      storage.set(
        collection,
        records.map((record) => clone(record)),
      );
    }
  }

  const rowList = (collection: string): unknown[] => {
    let list = storage.get(collection);

    if (list === undefined) {
      list = [];
      storage.set(collection, list);
    }

    return list;
  };

  const adapter: StorageAdapter = {
    read: (async (collection: string, id?: string) => {
      const list = rowList(collection);

      if (id === undefined) {
        return clone(list);
      }

      const found = list.find(
        (row) => typeof row === 'object' && row !== null && (row as { id?: string }).id === id,
      );

      return clone(found ?? null);
    }) as StorageAdapter['read'],
    write: async (collection: string, record: SyncableRecord) => {
      writes.push({ collection, record: clone(record) });
      const list = rowList(collection);
      const at = list.findIndex(
        (row) =>
          typeof row === 'object' && row !== null && (row as { id?: string }).id === record.id,
      );

      if (at === -1) {
        list.push(clone(record));
      } else {
        list[at] = clone(record);
      }
    },
    list: async (collection: string, query?: ListQuery) => {
      lists.push({ collection, query });
      const pending = gate;

      if (pending !== null) {
        await pending;
      }

      if (fail !== null && fail(collection)) {
        throw new Error('storage offline raw');
      }

      const list = rowList(collection);
      const visible =
        query?.includeDeleted === true
          ? list
          : list.filter(
              (row) =>
                typeof row === 'object' &&
                row !== null &&
                (row as { deletedAt?: unknown }).deletedAt === null,
            );

      return clone(visible) as unknown as SyncableRecord[];
    },
    delete: async (collection: string, id: string) => {
      deletes.push({ collection, id });
      const list = rowList(collection);
      const at = list.findIndex(
        (row) => typeof row === 'object' && row !== null && (row as { id?: string }).id === id,
      );

      if (at !== -1) {
        list.splice(at, 1);
      }
    },
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: Object.fromEntries(
        [...storage.entries()].map(([collection, list]) => [collection, clone(list)]),
      ) as unknown as ExportBlob['collections'],
    }),
    import: async (): Promise<ImportResult> => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return {
    adapter,
    writes,
    deletes,
    lists,
    seed(collection, record) {
      rowList(collection).push(clone(record));
    },
    rows(collection) {
      return clone(rowList(collection));
    },
    setGate(nextGate) {
      gate = nextGate;
    },
    setFail(predicate) {
      fail = predicate;
    },
    listCount(collection) {
      return lists.filter((call) => call.collection === collection).length;
    },
  };
}

export function makeServices(
  adapter: StorageAdapter,
  overrides: Partial<Pick<AppServices, 'now' | 'timeZone'>> = {},
): AppServices {
  return {
    adapter,
    now: overrides.now ?? ((): string => NOW),
    timeZone: overrides.timeZone ?? FALLBACK_ZONE,
  };
}

/** Minimal `ImportServices` for mounting the real `/plan` route with injected app services. */
export function makeImportServices(services: AppServices): ImportServices {
  return {
    store: {
      listActivities: async () => [],
      saveActivity: async () => undefined,
      listPlans: async () => [],
    },
    parseFile: async () => {
      throw new Error('the F02 calendar suite uploads no file');
    },
    now: services.now,
    timeZone: services.timeZone,
  };
}

/** The F01 builder oracle for one plan/settings/clock combination. */
export function oracleIcs(options: {
  readonly plan: Plan;
  readonly timeZone: string;
  readonly defaultSessionTimes: PlanIcsSessionTimes;
  readonly now?: string;
}): PlanIcsResult {
  return buildPlanIcs({
    plan: options.plan,
    timeZone: options.timeZone,
    defaultSessionTimes: options.defaultSessionTimes,
    now: options.now ?? NOW,
  });
}
