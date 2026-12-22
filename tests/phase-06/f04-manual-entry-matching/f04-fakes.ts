/**
 * F04 — QA doubles for the manual-entry save path and the derived-on-read store.
 *
 * Sources: the feature card (REQ-F04-2, REQ-F04-8, AC-F04-2, AC-F04-4, AC-F04-8), DR-74 §C
 * (the components receive `ImportServices`, so an in-memory `ActivityStore` is injected — no
 * Dexie, no IndexedDB, no Worker in tests) and DR-75 items 1 and 4.
 *
 * Two layers are doubled, deliberately:
 * - `createFakeActivityStore` — the `ActivityStore` the UI holds. It records every call, so a
 *   suite can prove a refused save wrote nothing and that a read never wrote at all.
 * - `createFakeAdapter` — the Phase 5 `StorageAdapter` under `createActivityStore`, so the
 *   real F01 store logic runs while the collections it touches stay observable. This is what
 *   proves "no `plans` write" (REQ-F04-8) rather than merely "no plan object changed".
 *
 * No network, no clock and no randomness: every value is passed in by the test.
 */
import type { Activity, Plan } from '@coach/shared';

import type { ActivityStore } from '../../../apps/web/src/import/activityStore';
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  SyncableRecord,
} from '../../../packages/storage/src/index';

/* -------------------------------------------------------------------------- */
/* Fake `ActivityStore`                                                       */
/* -------------------------------------------------------------------------- */

/** A recording, fail-on-demand `ActivityStore`. */
export interface FakeActivityStore extends ActivityStore {
  /** Every call, in order: `listActivities` / `saveActivity` / `listPlans`. */
  readonly calls: string[];
  /** Every `saveActivity` argument, including any that were then rejected. */
  readonly attempts: Activity[];
  /** The rows actually stored (a refused or failed write stores nothing). */
  readonly records: Activity[];
  /** The plans `listPlans` answers with. */
  readonly plans: Plan[];
  failNextSave(error: Error): void;
  failNextList(error: Error): void;
  failNextPlans(error: Error): void;
}

export interface FakeStoreOptions {
  readonly activities?: readonly Activity[];
  readonly plans?: readonly Plan[];
}

export function createFakeActivityStore(options: FakeStoreOptions = {}): FakeActivityStore {
  const calls: string[] = [];
  const attempts: Activity[] = [];
  const records: Activity[] = (options.activities ?? []).map((record) => ({ ...record }));
  const plans: Plan[] = (options.plans ?? []).map((plan) => ({ ...plan }));
  const saveFailures: Error[] = [];
  const listFailures: Error[] = [];
  const planFailures: Error[] = [];

  return {
    calls,
    attempts,
    records,
    plans,
    failNextSave: (error: Error): void => {
      saveFailures.push(error);
    },
    failNextList: (error: Error): void => {
      listFailures.push(error);
    },
    failNextPlans: (error: Error): void => {
      planFailures.push(error);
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
      const failure = planFailures.shift();
      if (failure !== undefined) {
        throw failure;
      }

      return plans.map((plan) => ({ ...plan }));
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Fake `StorageAdapter` (the layer under the real F01 store)                 */
/* -------------------------------------------------------------------------- */

/** One recorded adapter call. */
export interface AdapterCall {
  readonly method: 'write' | 'list';
  readonly collection: CollectionName;
}

/** An in-memory `StorageAdapter` that records every call and its collection. */
export interface FakeAdapter extends StorageAdapter {
  readonly calls: AdapterCall[];
  rows(collection: CollectionName): SyncableRecord[];
  seed(collection: CollectionName, records: readonly SyncableRecord[]): void;
  /** Every collection that was ever written to, in call order. */
  writtenCollections(): CollectionName[];
}

export function createFakeAdapter(): FakeAdapter {
  const calls: AdapterCall[] = [];
  const data = new Map<CollectionName, SyncableRecord[]>();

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
    writtenCollections: (): CollectionName[] =>
      calls.filter((call) => call.method === 'write').map((call) => call.collection),
    read,
    write: async (collection: CollectionName, record: SyncableRecord): Promise<void> => {
      calls.push({ method: 'write', collection });
      data.set(collection, [...rowsOf(collection), record]);
    },
    list: async (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
      void query;
      calls.push({ method: 'list', collection });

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
    // The store does not subscribe in Phase 6; a no-op unsubscribe keeps the interface complete.
    onChange: (): (() => void) => () => undefined,
  };
}
