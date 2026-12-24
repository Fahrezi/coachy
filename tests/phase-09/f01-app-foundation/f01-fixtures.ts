import type { UserSettings } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type ListQuery,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../../../apps/web/src/app/services';

export const NOW = '2026-12-06T05:00:00.000Z';
export const TIME_ZONE = 'Asia/Jakarta';
export const FIXED_ULID = '01J000000000000000000000A1';
export const XSS_PAYLOAD = '<script>alert(1)</script>';
export const XSS_IMG = '<img src=x onerror=alert(1)>';

export const SETTINGS_ID = '01J000000000000000000000S1';

/** One valid `UserSettings` record (schema defaults, AI disabled). */
export function makeSettingsRecord(overrides: Partial<UserSettings> = {}): UserSettings {
  return {
    id: SETTINGS_ID,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    timezone: TIME_ZONE,
    units: 'metric',
    defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
    ai: { enabled: false, monthlyCallBudget: 20 },
    ...overrides,
  };
}

/** One generic record envelope for a collection. */
export function makeRecord(id: string, overrides: Partial<SyncableRecord> = {}): SyncableRecord {
  return {
    id,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

/** An `ExportBlob` with all fourteen collections present (empty unless supplied). */
export function makeExportBlob(
  records: Partial<Record<CollectionName, readonly SyncableRecord[]>> = {},
): ExportBlob {
  const collections = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    collections[name] = [...(records[name] ?? [])];
  }

  return {
    schemaVersion: 2,
    exportedAt: NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections,
  };
}

export interface AdapterRecorder {
  readonly adapter: StorageAdapter;
  readonly writes: { collection: CollectionName; record: SyncableRecord }[];
  readonly deletes: { collection: CollectionName; id: string }[];
  readonly reads: { collection: CollectionName; id?: string }[];
  readonly lists: { collection: CollectionName; query?: ListQuery }[];
  readonly imports: ExportBlob[];
}

export interface FakeAdapterOptions {
  readonly read?: StorageAdapter['read'];
  readonly write?: StorageAdapter['write'];
  readonly list?: StorageAdapter['list'];
  readonly delete?: StorageAdapter['delete'];
  readonly export?: StorageAdapter['export'];
  readonly import?: StorageAdapter['import'];
}

/** A recording in-memory `StorageAdapter` double; no Dexie, no IndexedDB. */
export function createFakeAdapter(options: FakeAdapterOptions = {}): AdapterRecorder {
  const writes: AdapterRecorder['writes'] = [];
  const deletes: AdapterRecorder['deletes'] = [];
  const reads: AdapterRecorder['reads'] = [];
  const lists: AdapterRecorder['lists'] = [];
  const imports: ExportBlob[] = [];

  const adapter: StorageAdapter = {
    read:
      options.read ??
      ((async (collection: CollectionName, id?: string) => {
        reads.push({ collection, id });
        return null;
      }) as StorageAdapter['read']),
    write:
      options.write ??
      (async (collection: CollectionName, record: SyncableRecord) => {
        writes.push({ collection, record });
      }),
    list:
      options.list ??
      (async (collection: CollectionName, query?: ListQuery) => {
        lists.push({ collection, query });
        return [];
      }),
    delete:
      options.delete ??
      (async (collection: CollectionName, id: string) => {
        deletes.push({ collection, id });
      }),
    export: options.export ?? (async () => makeExportBlob()),
    import:
      options.import ??
      (async (blob: ExportBlob): Promise<ImportResult> => {
        imports.push(blob);
        return { added: 1, updated: 2, deleted: 3, skipped: 4 };
      }),
    onChange: () => () => undefined,
  };

  return { adapter, writes, deletes, reads, lists, imports };
}

/** The injected `AppServices` bundle, deterministic clock/zone. */
export function makeServices(
  adapter: StorageAdapter,
  overrides: Partial<Pick<AppServices, 'now' | 'timeZone'>> = {},
): AppServices {
  return {
    adapter,
    now: overrides.now ?? ((): string => NOW),
    timeZone: overrides.timeZone ?? TIME_ZONE,
  };
}

/** Install a `navigator.storage` double for the duration of one test. */
export function setPersist(value: unknown): void {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: {
      persist: () => Promise.resolve(value),
    },
  });
}

export function clearPersist(): void {
  delete (navigator as unknown as Record<string, unknown>).storage;
}

/** A minimal fake `ReviewStore` for the Home review-card mount. */
export function makeReviewServices(): {
  store: {
    listRunReviews: () => Promise<[]>;
    saveRunReview: () => Promise<void>;
    listStrengthReviews: () => Promise<[]>;
    saveStrengthReview: () => Promise<void>;
    listFollowUps: () => Promise<[]>;
    saveFollowUp: () => Promise<void>;
    listDrafts: () => Promise<[]>;
    saveDraft: () => Promise<void>;
    deleteDraft: () => Promise<void>;
    listPlans: () => Promise<[]>;
    listActivities: () => Promise<[]>;
  };
  now: () => string;
  timeZone: string;
} {
  return {
    store: {
      listRunReviews: async () => [],
      saveRunReview: async () => undefined,
      listStrengthReviews: async () => [],
      saveStrengthReview: async () => undefined,
      listFollowUps: async () => [],
      saveFollowUp: async () => undefined,
      listDrafts: async () => [],
      saveDraft: async () => undefined,
      deleteDraft: async () => undefined,
      listPlans: async () => [],
      listActivities: async () => [],
    },
    now: () => NOW,
    timeZone: TIME_ZONE,
  };
}

/** Flush pending microtasks/timers without relying on wall-clock time. */
export async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}
