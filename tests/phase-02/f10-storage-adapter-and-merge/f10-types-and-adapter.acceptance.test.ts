/**
 * F10 — `types.ts` and `adapter.ts` acceptance tests (REQ-F10-2..REQ-F10-5,
 * AC-F10-7, AC-F10-8).
 *
 * Runtime assertions only: the declared type shapes of `CollectionName`,
 * `SyncableRecord`, `MergeableRecord`, `ListQuery`, `StorageChange`,
 * `ExportBlob`, `ImportResult` and `StorageAdapter` are pinned by the static
 * scans in `f10-source-scan.test.mjs`, and the `StorageAdapter` type is
 * machine-checked by `f10-typecheck.test.mjs`.
 */
import { describe, expect, it, vi } from 'vitest';

import * as adapterModule from '../../../packages/storage/src/adapter';
import type {
  CollectionName,
  ExportBlob,
  ImportResult,
  ListQuery,
  StorageAdapter,
  StorageChange,
  SyncableRecord,
} from '../../../packages/storage/src/index';
import * as typesModule from '../../../packages/storage/src/types';
import { COLLECTION_NAMES } from '../../../packages/storage/src/types';

const EXPECTED_COLLECTION_NAMES = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
] as const;

const PHASE_FIVE_REVIEW_NAMES = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
] as const;

/**
 * Phase 05 F02 (DR-69 B, QA-only, pre-authorized, exact): `COLLECTION_NAMES` is
 * the nine Phase 4 names followed by the five review tables of `DR-67`; the two
 * halves stay separately pinned so a reorder cannot pass silently.
 */
const EXPECTED_ALL_COLLECTION_NAMES = [
  ...EXPECTED_COLLECTION_NAMES,
  ...PHASE_FIVE_REVIEW_NAMES,
] as const;

describe('REQ-F10-2 / AC-F10-8 — CollectionName and COLLECTION_NAMES', () => {
  it('COLLECTION_NAMES is exactly the fourteen contracted names in the contracted order', () => {
    expect(COLLECTION_NAMES).toEqual(EXPECTED_ALL_COLLECTION_NAMES);
    expect(COLLECTION_NAMES).toHaveLength(14);
    // The Phase 4 half stays first, in its original order and length.
    expect(COLLECTION_NAMES.slice(0, 9)).toEqual(EXPECTED_COLLECTION_NAMES);
  });

  it('contains no duplicates and no empty entry', () => {
    expect(new Set(COLLECTION_NAMES).size).toBe(COLLECTION_NAMES.length);
    for (const name of COLLECTION_NAMES) {
      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it('declares the five Phase 5 review collections in the DR-67 order (DR-03)', () => {
    // Inverted at F02: DR-03 assigns the review tables to this phase, so the
    // "absent" arm becomes an exact positive pin on the five-name tail.
    expect(COLLECTION_NAMES.slice(9)).toEqual(PHASE_FIVE_REVIEW_NAMES);
    for (const reviewName of PHASE_FIVE_REVIEW_NAMES) {
      expect(
        (COLLECTION_NAMES as readonly string[]).includes(reviewName),
        `${reviewName} belongs to Phase 5 (DR-03)`,
      ).toBe(true);
    }
  });

  it('types.ts exposes COLLECTION_NAMES and REVIEW_COLLECTION_NAMES as its only runtime values', () => {
    expect(Object.keys(typesModule).sort()).toEqual([
      'COLLECTION_NAMES',
      'REVIEW_COLLECTION_NAMES',
    ]);
    expect(typesModule.REVIEW_COLLECTION_NAMES).toEqual(PHASE_FIVE_REVIEW_NAMES);
    expect(Object.isFrozen(typesModule.REVIEW_COLLECTION_NAMES)).toBe(true);
  });

  it('the names are a stable, frozen-by-reading list (iteration is deterministic)', () => {
    const first = [...COLLECTION_NAMES];
    const second = [...COLLECTION_NAMES];

    expect(first).toEqual(second);
    expect(first).toEqual(EXPECTED_ALL_COLLECTION_NAMES);
    expect(COLLECTION_NAMES[0]).toBe('profile');
    expect(COLLECTION_NAMES[8]).toBe('syncQueue');
    expect(COLLECTION_NAMES[9]).toBe('runReviews');
    expect(COLLECTION_NAMES[13]).toBe('drafts');
  });
});

describe('REQ-F10-5 / AC-F10-7 — StorageAdapter declares no runtime member and is implementable', () => {
  it('adapter.ts exposes no runtime value (the contract is types only)', () => {
    expect(Object.keys(adapterModule)).toEqual([]);
    expect('default' in adapterModule).toBe(false);
  });

  it('a stub with exactly the seven contracted members satisfies the contract', async () => {
    const store = new Map<CollectionName, Map<string, SyncableRecord>>();
    const listeners = new Set<(change: StorageChange) => void>();

    const collectionOf = (collection: CollectionName): Map<string, SyncableRecord> => {
      let bucket = store.get(collection);
      if (bucket === undefined) {
        bucket = new Map<string, SyncableRecord>();
        store.set(collection, bucket);
      }
      return bucket;
    };

    function read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
    function read(collection: CollectionName): Promise<SyncableRecord[]>;
    function read(
      collection: CollectionName,
      id?: string,
    ): Promise<SyncableRecord | null | SyncableRecord[]> {
      if (id === undefined) {
        return Promise.resolve([...collectionOf(collection).values()]);
      }
      return Promise.resolve(collectionOf(collection).get(id) ?? null);
    }

    const stub: StorageAdapter = {
      read,
      write: (collection: CollectionName, record: SyncableRecord): Promise<void> => {
        collectionOf(collection).set(record.id, record);
        for (const listener of listeners) {
          listener({ collection, id: record.id, type: 'write' });
        }
        return Promise.resolve();
      },
      list: (collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]> => {
        expect(query === undefined || typeof query === 'object').toBe(true);
        return Promise.resolve([...collectionOf(collection).values()]);
      },
      delete: (collection: CollectionName, id: string): Promise<void> => {
        collectionOf(collection).delete(id);
        for (const listener of listeners) {
          listener({ collection, id, type: 'delete' });
        }
        return Promise.resolve();
      },
      export: (): Promise<ExportBlob> =>
        Promise.resolve({
          schemaVersion: 1,
          exportedAt: '2026-12-06T10:00:00Z',
          checksum: 'sha256:0',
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
        expect(blob.schemaVersion).toBe(1);
        return Promise.resolve({ added: 0, updated: 0, deleted: 0, skipped: 0 });
      },
      onChange: (cb: (change: StorageChange) => void): (() => void) => {
        listeners.add(cb);
        return () => {
          listeners.delete(cb);
        };
      },
    };

    expect(Object.keys(stub).sort()).toEqual([
      'delete',
      'export',
      'import',
      'list',
      'onChange',
      'read',
      'write',
    ]);

    const record: SyncableRecord = {
      id: 'REC-1',
      schemaVersion: 1,
      createdAt: '2026-12-06T09:00:00Z',
      updatedAt: '2026-12-06T10:00:00Z',
      deletedAt: null,
    };

    const onChange = vi.fn();
    const unsubscribe = stub.onChange(onChange);

    expect(typeof unsubscribe).toBe('function');

    const writeResult = stub.write('activities', record);
    expect(writeResult).toBeInstanceOf(Promise);
    await expect(writeResult).resolves.toBeUndefined();

    await expect(stub.read('activities')).resolves.toEqual([record]);
    await expect(stub.read('activities', 'REC-1')).resolves.toEqual(record);
    await expect(stub.read('activities', 'missing')).resolves.toBeNull();
    await expect(
      stub.list('activities', { ids: ['REC-1'], includeDeleted: false }),
    ).resolves.toEqual([record]);

    const exportResult = await stub.export();
    expect(exportResult.collections.activities).toEqual([]);
    expect(Object.keys(exportResult.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    await expect(stub.import(exportResult)).resolves.toEqual({
      added: 0,
      updated: 0,
      deleted: 0,
      skipped: 0,
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ collection: 'activities', id: 'REC-1', type: 'write' });

    unsubscribe();
    unsubscribe();

    const deleteResult = stub.delete('activities', 'REC-1');
    expect(deleteResult).toBeInstanceOf(Promise);
    await deleteResult;

    expect(onChange).toHaveBeenCalledTimes(1);
    await expect(stub.read('activities', 'REC-1')).resolves.toBeNull();
  });

  it('every collection name is usable as a StorageAdapter collection key', () => {
    const keys: CollectionName[] = [...COLLECTION_NAMES];
    const collections = Object.fromEntries(keys.map((key) => [key, [] as SyncableRecord[]]));

    expect(Object.keys(collections).sort()).toEqual([...EXPECTED_ALL_COLLECTION_NAMES].sort());
    expect(Object.keys(collections)).toHaveLength(14);
  });
});
