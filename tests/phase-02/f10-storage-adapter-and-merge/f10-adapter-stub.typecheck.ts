/**
 * F10 — AC-F10-7 type-level proof: `StorageAdapter` is implementable by an
 * object carrying exactly the seven contracted members, and an interface that
 * adds an eighth required member is NOT satisfied by that object.
 *
 * This file is not a Vitest test (no `.test.ts` suffix). It is compiled by
 * `f10-typecheck.test.mjs` with the workspace TypeScript under the strict
 * flags of `tsconfig.base.json`, so a contract change that makes the stub
 * incomplete fails the guard.
 */
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  StorageChange,
  SyncableRecord,
} from '../../../packages/storage/src/index';

function read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
function read(collection: CollectionName): Promise<SyncableRecord[]>;
function read(
  collection: CollectionName,
  id?: string,
): Promise<SyncableRecord | null | SyncableRecord[]> {
  void collection;

  if (id === undefined) {
    return Promise.resolve([]);
  }

  return Promise.resolve(null);
}

/** Exactly the seven contracted members (both `read` overloads included). */
export const stubAdapter: StorageAdapter = {
  read,
  write: (collection: CollectionName, record: SyncableRecord): Promise<void> => {
    void collection;
    void record;
    return Promise.resolve();
  },
  list: (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
    void collection;
    void query;
    return Promise.resolve([]);
  },
  delete: (collection: CollectionName, id: string): Promise<void> => {
    void collection;
    void id;
    return Promise.resolve();
  },
  export: (): Promise<ExportBlob> =>
    Promise.resolve({
      schemaVersion: 1,
      exportedAt: '2026-12-06T10:00:00Z',
      checksum: 'sha256:stub',
      collections: {
        profile: [],
        plans: [],
        activities: [],
        laps: [],
        strength: [],
        advice: [],
        adjustments: [],
        settings: [],
        syncQueue: [],
        runReviews: [],
        strengthReviews: [],
        followUps: [],
        weeklyReviews: [],
        drafts: [],
      },
    }),
  import: (blob: ExportBlob): Promise<ImportResult> => {
    void blob;
    return Promise.resolve({ added: 0, updated: 0, deleted: 0, skipped: 0 });
  },
  onChange: (cb: (change: StorageChange) => void): (() => void) => {
    void cb;
    return () => undefined;
  },
};

/** An adapter contract with one extra required member. */
interface ExtendedAdapter extends StorageAdapter {
  ping(): Promise<void>;
}

// The stub implements exactly the seven contracted members, so it must NOT be
// assignable to an interface that demands an eighth one. If `StorageAdapter`
// ever loses a required member, this directive becomes unused and tsc fails.
// @ts-expect-error - an adapter with an extra required member cannot be satisfied by the seven-member stub
export const extendedAdapter: ExtendedAdapter = stubAdapter;
